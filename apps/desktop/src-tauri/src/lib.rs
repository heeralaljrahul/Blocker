use std::sync::Mutex;
use std::time::Duration;

use lull_engine::apps::SystemProcesses;
use lull_engine::engine::{now_ms, EngineError, FileHosts};
use lull_engine::{ActiveSession, Engine, SessionPlan, Status};
use serde::Serialize;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, WindowEvent};

const TRAY_ID: &str = "main-tray";
const ELEVATED_FLAG: &str = "--elevated-from";
const MINIMIZED_FLAG: &str = "--minimized";

struct AppState {
    engine: Mutex<Engine>,
    hosts: FileHosts,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct CmdError {
    code: String,
    message: String,
    until: Option<u64>,
}

impl From<EngineError> for CmdError {
    fn from(e: EngineError) -> Self {
        let message = e.to_string();
        let (code, until) = match &e {
            EngineError::Locked { until } => ("LOCKED", Some(*until)),
            EngineError::NoSession => ("NO_SESSION", None),
            EngineError::Invalid { .. } => ("INVALID", None),
            EngineError::Io { .. } => ("IO", None),
        };
        CmdError { code: code.into(), message, until }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Capabilities {
    platform: &'static str,
    hosts_writable: bool,
    hosts_path: String,
    can_elevate: bool,
}

#[tauri::command]
fn get_status(state: tauri::State<AppState>) -> Status {
    state.engine.lock().unwrap().status(now_ms())
}

#[tauri::command]
fn start_session(app: AppHandle, state: tauri::State<AppState>, plan: SessionPlan) -> Result<ActiveSession, CmdError> {
    let s = state.engine.lock().unwrap().start(plan, now_ms())?;
    enforce_now(&app); // apply immediately rather than waiting for the next tick
    Ok(s)
}

#[tauri::command]
fn end_session(app: AppHandle, state: tauri::State<AppState>) -> Result<(), CmdError> {
    state.engine.lock().unwrap().end(now_ms())?;
    enforce_now(&app);
    Ok(())
}

#[tauri::command]
fn extend_session(state: tauri::State<AppState>, minutes: u32) -> Result<ActiveSession, CmdError> {
    Ok(state.engine.lock().unwrap().extend(minutes, now_ms())?)
}

#[tauri::command]
fn get_capabilities(state: tauri::State<AppState>) -> Capabilities {
    Capabilities {
        platform: std::env::consts::OS,
        hosts_writable: state.hosts.writable(),
        hosts_path: state.hosts.path.display().to_string(),
        can_elevate: cfg!(windows),
    }
}

/// Windows: restart this app elevated (UAC prompt) so it can edit the hosts file.
#[tauri::command]
fn relaunch_as_admin(app: AppHandle) -> Result<(), CmdError> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        let exe = std::env::current_exe().map_err(|e| CmdError { code: "IO".into(), message: e.to_string(), until: None })?;
        let script = format!(
            "Start-Process -FilePath '{}' -ArgumentList '{} {}' -Verb RunAs",
            exe.display().to_string().replace('\'', "''"),
            ELEVATED_FLAG,
            std::process::id()
        );
        let ok = std::process::Command::new("powershell")
            .args(["-NoProfile", "-NonInteractive", "-Command", &script])
            .creation_flags(CREATE_NO_WINDOW)
            .status()
            .map(|s| s.success())
            .unwrap_or(false);
        if !ok {
            return Err(CmdError { code: "CANCELLED".into(), message: "Administrator access wasn't granted.".into(), until: None });
        }
        // The elevated copy waits for us to exit before taking over.
        app.exit(0);
        Ok(())
    }
    #[cfg(not(windows))]
    {
        let _ = app;
        Err(CmdError { code: "UNSUPPORTED".into(), message: "Run the app with sudo to enable website blocking on this OS.".into(), until: None })
    }
}

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

/// Run one enforcement pass and notify the UI.
fn enforce_now(app: &AppHandle) {
    let state = app.state::<AppState>();
    let mut procs = SystemProcesses::default();
    let (report, status) = {
        let mut engine = state.engine.lock().unwrap();
        let now = now_ms();
        let report = engine.tick(now, &mut procs, &state.hosts);
        (report, engine.status(now))
    };
    if !report.stopped.is_empty() {
        let names: Vec<String> = report.stopped.iter().map(|(n, _)| n.clone()).collect();
        show_main(app);
        let _ = app.emit("app-blocked", names);
    }
    if report.expired {
        let _ = app.emit("session-ended", ());
    }
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        let tip = match &status.session {
            Some(s) => format!("{} — focusing, {} min left", app.package_info().name, (s.end_at.saturating_sub(status.now) + 59_999) / 60_000),
            None => format!("{} — idle", app.package_info().name),
        };
        let _ = tray.set_tooltip(Some(tip));
    }
    let _ = app.emit("status", status);
}

/// Quit, unless a locked session is running. An unlocked session is ended (and cleaned up) first.
fn try_quit(app: &AppHandle) {
    let state = app.state::<AppState>();
    let refused = {
        let mut engine = state.engine.lock().unwrap();
        let now = now_ms();
        match engine.end(now) {
            Err(EngineError::Locked { until }) => Some(until),
            _ => None,
        }
    };
    if let Some(until) = refused {
        show_main(app);
        let _ = app.emit("quit-refused", until);
        return;
    }
    enforce_now(app); // removes our hosts entries
    app.exit(0);
}

/// If we were relaunched elevated, wait (max 15 s) for the previous instance to exit so the
/// single-instance lock is free.
fn wait_for_previous_instance() {
    let args: Vec<String> = std::env::args().collect();
    let Some(pos) = args.iter().position(|a| a == ELEVATED_FLAG) else { return };
    let Some(pid) = args.get(pos + 1).and_then(|p| p.parse::<u32>().ok()) else { return };
    let Ok(mut sys) = sysinfo::System::new() else { return };
    for _ in 0..150 {
        sys.refresh_processes(sysinfo::ProcessesToUpdate::Some(&[sysinfo::Pid::from_u32(pid)]), true);
        if sys.process(sysinfo::Pid::from_u32(pid)).is_none() {
            return;
        }
        std::thread::sleep(Duration::from_millis(100));
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    wait_for_previous_instance();
    let start_minimized = std::env::args().any(|a| a == MINIMIZED_FLAG);

    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| show_main(app)))
        .plugin(tauri_plugin_autostart::init(tauri_plugin_autostart::MacosLauncher::LaunchAgent, Some(vec![MINIMIZED_FLAG])))
        .setup(move |app| {
            let dir = app.path().app_data_dir()?;
            let engine = Engine::load(dir.join("state.json"));
            app.manage(AppState { engine: Mutex::new(engine), hosts: FileHosts::system() });

            let open = MenuItem::with_id(app, "open", "Open", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open, &quit])?;
            TrayIconBuilder::with_id(TRAY_ID)
                .icon(app.default_window_icon().cloned().expect("bundle has an icon"))
                .tooltip(app.package_info().name.clone())
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => show_main(app),
                    "quit" => try_quit(app),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                        show_main(tray.app_handle());
                    }
                })
                .build(app)?;

            // Enforcement loop: independent of the window, so sessions end on time even when hidden.
            let handle = app.handle().clone();
            std::thread::spawn(move || loop {
                enforce_now(&handle);
                std::thread::sleep(Duration::from_secs(1));
            });

            if !start_minimized {
                show_main(app.handle());
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            // Closing the window hides it to the tray; enforcement keeps running.
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_status,
            start_session,
            end_session,
            extend_session,
            get_capabilities,
            relaunch_as_admin
        ])
        .run(tauri::generate_context!())
        .expect("error while running the app");
}
