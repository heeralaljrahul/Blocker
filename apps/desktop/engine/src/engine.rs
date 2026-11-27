use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use serde::Serialize;

use crate::apps::{is_protected, normalize_app_name, ProcessControl};
use crate::hosts;
use crate::session::{ActiveSession, BypassEvent, BypassKind, PersistedState, SessionPlan};

pub const MAX_SESSION_MINUTES: u32 = 7 * 24 * 60;
const BYPASS_LOG_CAP: usize = 500;

pub fn now_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "code", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum EngineError {
    /// A locked session is running; it can't be ended, shortened or replaced (HTTP 409 analogue).
    Locked { until: u64 },
    NoSession,
    Invalid { reason: String },
    Io { reason: String },
}

impl std::fmt::Display for EngineError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            EngineError::Locked { .. } => write!(f, "This session is locked and can't be ended until it's over."),
            EngineError::NoSession => write!(f, "There's no session running."),
            EngineError::Invalid { reason } => write!(f, "{reason}"),
            EngineError::Io { reason } => write!(f, "{reason}"),
        }
    }
}

/// Where the hosts file lives and how to flush DNS. Swappable for tests.
pub trait HostsIo {
    fn read(&self) -> io::Result<String>;
    fn write(&self, content: &str) -> io::Result<()>;
    fn flush_dns(&self) {}
}

pub struct FileHosts {
    pub path: PathBuf,
}

impl FileHosts {
    pub fn system() -> Self {
        #[cfg(windows)]
        let path = {
            let root = std::env::var("SystemRoot").unwrap_or_else(|_| "C:\\Windows".into());
            PathBuf::from(root).join("System32\\drivers\\etc\\hosts")
        };
        #[cfg(not(windows))]
        let path = PathBuf::from("/etc/hosts");
        Self { path }
    }

    /// Can we write the hosts file? (On Windows this needs an elevated process.)
    pub fn writable(&self) -> bool {
        fs::OpenOptions::new().append(true).open(&self.path).is_ok()
    }
}

impl HostsIo for FileHosts {
    fn read(&self) -> io::Result<String> {
        fs::read_to_string(&self.path)
    }

    fn write(&self, content: &str) -> io::Result<()> {
        // Write in place (not rename): the hosts file's ACLs and attributes must be kept.
        fs::write(&self.path, content)
    }

    fn flush_dns(&self) {
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            const CREATE_NO_WINDOW: u32 = 0x0800_0000;
            let _ = std::process::Command::new("ipconfig").arg("/flushdns").creation_flags(CREATE_NO_WINDOW).status();
        }
        #[cfg(target_os = "macos")]
        {
            let _ = std::process::Command::new("dscacheutil").arg("-flushcache").status();
            let _ = std::process::Command::new("killall").args(["-HUP", "mDNSResponder"]).status();
        }
        #[cfg(target_os = "linux")]
        {
            let _ = std::process::Command::new("resolvectl").arg("flush-caches").stderr(std::process::Stdio::null()).status();
        }
    }
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TickReport {
    /// The session reached end_at during this tick and was cleaned up.
    pub expired: bool,
    /// Apps stopped this tick: (process name, rule id).
    pub stopped: Vec<(String, String)>,
    /// The hosts file was changed this tick.
    pub hosts_written: bool,
    /// Our hosts section had been removed/edited mid-session and was put back.
    pub hosts_repaired: bool,
    /// Website blocking couldn't be applied (usually: not running as administrator).
    pub hosts_error: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    pub now: u64,
    pub session: Option<ActiveSession>,
    pub can_end: bool,
    pub bypass_attempts: usize,
    pub websites_enforced: bool,
    pub hosts_error: Option<String>,
}

/// Owns the persisted state. Call [`Engine::tick`] about once a second from a background thread.
pub struct Engine {
    state: PersistedState,
    state_path: PathBuf,
    last_hosts_error: Option<String>,
    /// Host entries we last wrote or verified in the hosts file.
    applied: Vec<String>,
    next_id: u64,
}

impl Engine {
    /// Load state from disk (missing/corrupt file → empty state; a corrupt file is kept aside).
    pub fn load(state_path: impl Into<PathBuf>) -> Self {
        let state_path = state_path.into();
        let state = match fs::read_to_string(&state_path) {
            Ok(s) => serde_json::from_str(&s).unwrap_or_else(|_| {
                let _ = fs::rename(&state_path, state_path.with_extension("corrupt.json"));
                PersistedState::default()
            }),
            Err(_) => PersistedState::default(),
        };
        Self { state, state_path, last_hosts_error: None, applied: Vec::new(), next_id: now_ms() }
    }

    pub fn state(&self) -> &PersistedState {
        &self.state
    }

    fn save(&self) -> Result<(), EngineError> {
        if let Some(dir) = self.state_path.parent() {
            fs::create_dir_all(dir).map_err(|e| EngineError::Io { reason: e.to_string() })?;
        }
        let tmp = self.state_path.with_extension("tmp");
        let json = serde_json::to_string_pretty(&self.state).expect("state serialises");
        fs::write(&tmp, json).and_then(|_| fs::rename(&tmp, &self.state_path)).map_err(|e| EngineError::Io { reason: e.to_string() })
    }

    pub fn status(&self, now: u64) -> Status {
        let session = self.state.session.clone().filter(|s| s.is_active(now));
        Status {
            now,
            can_end: session.as_ref().map(|s| s.can_modify(now)).unwrap_or(false),
            session,
            bypass_attempts: self.state.bypass_log.len(),
            websites_enforced: !self.applied.is_empty() && self.active(now).is_some(),
            hosts_error: self.last_hosts_error.clone(),
        }
    }

    fn active(&self, now: u64) -> Option<&ActiveSession> {
        self.state.session.as_ref().filter(|s| s.is_active(now))
    }

    /// Start a session now. Replaces an unlocked running session; refuses while a locked one runs.
    pub fn start(&mut self, plan: SessionPlan, now: u64) -> Result<ActiveSession, EngineError> {
        if let Some(cur) = self.active(now) {
            if !cur.can_modify(now) {
                return Err(EngineError::Locked { until: cur.end_at });
            }
        }
        if plan.duration_minutes == 0 || plan.duration_minutes > MAX_SESSION_MINUTES {
            return Err(EngineError::Invalid { reason: format!("Session length must be between 1 minute and {} days.", MAX_SESSION_MINUTES / 1440) });
        }
        if plan.hosts.is_empty() && plan.apps.is_empty() {
            return Err(EngineError::Invalid { reason: "Pick at least one blocklist with a website or app in it.".into() });
        }
        if let Some(bad) = plan.hosts.iter().find(|h| !hosts::is_valid_host(&h.host)) {
            return Err(EngineError::Invalid { reason: format!("\"{}\" isn't a valid website address.", bad.host) });
        }
        if let Some(bad) = plan.apps.iter().find(|a| normalize_app_name(&a.name).is_empty() || is_protected(&a.name)) {
            return Err(EngineError::Invalid { reason: format!("\"{}\" is a system app and can't be blocked.", bad.name) });
        }
        self.next_id += 1;
        let session = ActiveSession {
            id: format!("s{:x}", self.next_id),
            start_at: now,
            end_at: now + u64::from(plan.duration_minutes) * 60_000,
            locked: plan.locked,
            blocklist_names: plan.blocklist_names,
            hosts: plan.hosts,
            apps: plan.apps.into_iter().map(|mut a| { a.name = normalize_app_name(&a.name); a }).collect(),
        };
        self.state.session = Some(session.clone());
        self.save()?;
        Ok(session)
    }

    /// End the running session now. Refused for an active locked session.
    pub fn end(&mut self, now: u64) -> Result<(), EngineError> {
        let cur = self.active(now).ok_or(EngineError::NoSession)?;
        if !cur.can_modify(now) {
            return Err(EngineError::Locked { until: cur.end_at });
        }
        self.state.session = None;
        self.save()
    }

    /// Push end_at later. Always allowed (even when locked) — focus can only be extended.
    pub fn extend(&mut self, minutes: u32, now: u64) -> Result<ActiveSession, EngineError> {
        if minutes == 0 || minutes > MAX_SESSION_MINUTES {
            return Err(EngineError::Invalid { reason: "Extend by between 1 minute and 7 days.".into() });
        }
        let s = self.state.session.as_mut().filter(|s| s.is_active(now)).ok_or(EngineError::NoSession)?;
        s.end_at = (s.end_at + u64::from(minutes) * 60_000).min(now + u64::from(MAX_SESSION_MINUTES) * 60_000).max(s.end_at);
        let out = s.clone();
        self.save()?;
        Ok(out)
    }

    fn log_bypass(&mut self, kind: BypassKind, rule_id: Option<String>, now: u64) {
        self.state.bypass_log.push(BypassEvent { at: now, kind, rule_id });
        let excess = self.state.bypass_log.len().saturating_sub(BYPASS_LOG_CAP);
        self.state.bypass_log.drain(..excess);
    }

    /// Enforce the current state once. Safe to call as often as you like.
    pub fn tick(&mut self, now: u64, procs: &mut dyn ProcessControl, hosts_io: &dyn HostsIo) -> TickReport {
        let mut report = TickReport::default();

        if let Some(s) = &self.state.session {
            if now >= s.end_at {
                self.state.session = None;
                report.expired = true;
            }
        }

        let wanted: Vec<String> = self.active(now).map(|s| s.hosts.iter().map(|h| h.host.clone()).collect()).unwrap_or_default();

        match hosts_io.read() {
            Ok(current) => {
                let desired = hosts::render(&current, &wanted);
                if desired != current {
                    if !wanted.is_empty() && self.applied == wanted && hosts::managed_hosts(&current) != wanted {
                        report.hosts_repaired = true;
                        self.log_bypass(BypassKind::HostsTampered, None, now);
                    }
                    match hosts_io.write(&desired) {
                        Ok(()) => {
                            report.hosts_written = true;
                            self.last_hosts_error = None;
                            hosts_io.flush_dns();
                        }
                        Err(e) => report.hosts_error = Some(describe_hosts_error(&e)),
                    }
                } else {
                    self.last_hosts_error = None;
                }
                if report.hosts_error.is_none() {
                    self.applied = wanted.clone();
                }
            }
            Err(e) => {
                report.hosts_error = Some(describe_hosts_error(&e));
                self.applied.clear();
            }
        }
        if report.hosts_error.is_some() {
            self.last_hosts_error = report.hosts_error.clone();
        }

        if let Some(s) = self.active(now).cloned() {
            if !s.apps.is_empty() {
                for p in procs.list() {
                    let name = normalize_app_name(&p.name);
                    if is_protected(&name) {
                        continue;
                    }
                    if let Some(target) = s.apps.iter().find(|a| a.name == name) {
                        if procs.kill(p.pid) {
                            report.stopped.push((p.name.clone(), target.rule_id.clone()));
                            self.log_bypass(BypassKind::AppLaunched, Some(target.rule_id.clone()), now);
                        }
                    }
                }
            }
        }

        if report.expired || report.hosts_repaired || !report.stopped.is_empty() {
            let _ = self.save();
        }
        report
    }

    pub fn state_path(&self) -> &Path {
        &self.state_path
    }
}

fn describe_hosts_error(e: &io::Error) -> String {
    if e.kind() == io::ErrorKind::PermissionDenied {
        "Website blocking needs administrator rights.".into()
    } else {
        format!("Couldn't update the hosts file: {e}")
    }
}
