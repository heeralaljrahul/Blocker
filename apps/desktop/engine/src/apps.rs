//! Process matching and control.

use sysinfo::{ProcessRefreshKind, ProcessesToUpdate, RefreshKind, System};

/// "Discord.exe" / "C:\\x\\Discord.exe" / "discord" → "discord". Mirrors `normalizeAppName` in TS.
pub fn normalize_app_name(input: &str) -> String {
    let base = input.trim().rsplit(['\\', '/']).next().unwrap_or("").to_lowercase();
    base.strip_suffix(".exe").map(str::to_string).unwrap_or(base)
}

/// Processes we refuse to stop no matter what a blocklist says: OS internals, shells and
/// ourselves. Blocking any of these would break the machine rather than a distraction.
pub const PROTECTED: &[&str] = &[
    "system", "idle", "registry", "smss", "csrss", "wininit", "winlogon", "services", "lsass",
    "svchost", "dwm", "explorer", "fontdrvhost", "conhost", "taskmgr", "sihost", "ctfmon",
    "runtimebroker", "searchhost", "startmenuexperiencehost", "shellexperiencehost",
    "securityhealthservice", "msmpeng", "spoolsv", "audiodg", "dllhost", "lull", "lull-desktop",
    "init", "systemd", "launchd", "kernel_task", "windowserver", "loginwindow", "finder", "dock",
    "xorg", "gnome-shell", "plasmashell", "sshd", "bash", "zsh", "sh", "powershell", "pwsh", "cmd",
];

pub fn is_protected(name: &str) -> bool {
    PROTECTED.contains(&normalize_app_name(name).as_str())
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ProcessInfo {
    pub pid: u32,
    pub name: String,
}

/// Abstraction over the OS process table so the engine can be tested without killing anything.
pub trait ProcessControl {
    fn list(&mut self) -> Vec<ProcessInfo>;
    fn kill(&mut self, pid: u32) -> bool;
}

pub struct SystemProcesses {
    sys: System,
    own_pid: u32,
}

impl Default for SystemProcesses {
    fn default() -> Self {
        Self {
            // Only fails on platforms sysinfo does not support (not Windows/macOS/Linux).
            sys: System::new_with_specifics(RefreshKind::nothing().with_processes(ProcessRefreshKind::nothing()))
                .expect("process listing is supported on this OS"),
            own_pid: std::process::id(),
        }
    }
}

impl ProcessControl for SystemProcesses {
    fn list(&mut self) -> Vec<ProcessInfo> {
        self.sys.refresh_processes_specifics(ProcessesToUpdate::All, true, ProcessRefreshKind::nothing());
        self.sys
            .processes()
            .iter()
            .filter(|(pid, _)| pid.as_u32() != self.own_pid)
            .map(|(pid, p)| ProcessInfo { pid: pid.as_u32(), name: p.name().to_string_lossy().into_owned() })
            .collect()
    }

    fn kill(&mut self, pid: u32) -> bool {
        if pid == self.own_pid {
            return false;
        }
        self.sys.process(sysinfo::Pid::from_u32(pid)).map(|p| p.kill()).unwrap_or(false)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_names() {
        assert_eq!(normalize_app_name("Discord.exe"), "discord");
        assert_eq!(normalize_app_name("C:\\Program Files\\Steam\\steam.EXE"), "steam");
        assert_eq!(normalize_app_name("/usr/bin/slack"), "slack");
        assert_eq!(normalize_app_name("  Battle.net.exe "), "battle.net");
    }

    #[test]
    fn protects_system_processes() {
        assert!(is_protected("explorer.exe"));
        assert!(is_protected("SVCHOST.EXE"));
        assert!(!is_protected("discord.exe"));
    }

    #[test]
    fn system_processes_lists_without_self_and_refuses_self_kill() {
        let mut p = SystemProcesses::default();
        let me = std::process::id();
        assert!(p.list().iter().all(|x| x.pid != me));
        assert!(!p.kill(me));
    }
}
