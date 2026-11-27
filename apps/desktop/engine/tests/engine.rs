use std::cell::RefCell;
use std::io;

use lull_engine::apps::{ProcessControl, ProcessInfo};
use lull_engine::engine::{HostsIo, FileHosts};
use lull_engine::hosts::{managed_hosts, BEGIN};
use lull_engine::session::BypassKind;
use lull_engine::{AppTarget, Engine, EngineError, HostTarget, SessionPlan};

const MIN: u64 = 60_000;
const T0: u64 = 1_800_000_000_000;

struct MemHosts {
    content: RefCell<String>,
    writable: bool,
}
impl MemHosts {
    fn new(writable: bool) -> Self {
        Self { content: RefCell::new("127.0.0.1 localhost\n".into()), writable }
    }
    fn get(&self) -> String {
        self.content.borrow().clone()
    }
}
impl HostsIo for MemHosts {
    fn read(&self) -> io::Result<String> {
        Ok(self.get())
    }
    fn write(&self, c: &str) -> io::Result<()> {
        if !self.writable {
            return Err(io::Error::from(io::ErrorKind::PermissionDenied));
        }
        *self.content.borrow_mut() = c.to_string();
        Ok(())
    }
}

#[derive(Default)]
struct FakeProcs {
    running: Vec<ProcessInfo>,
    killed: Vec<u32>,
}
impl ProcessControl for FakeProcs {
    fn list(&mut self) -> Vec<ProcessInfo> {
        self.running.clone()
    }
    fn kill(&mut self, pid: u32) -> bool {
        self.running.retain(|p| p.pid != pid);
        self.killed.push(pid);
        true
    }
}

fn plan(minutes: u32, locked: bool) -> SessionPlan {
    SessionPlan {
        duration_minutes: minutes,
        locked,
        blocklist_names: vec!["Distractions".into()],
        hosts: vec![
            HostTarget { host: "example.com".into(), rule_id: "r1".into() },
            HostTarget { host: "www.example.com".into(), rule_id: "r1".into() },
        ],
        apps: vec![AppTarget { name: "Discord.exe".into(), rule_id: "r2".into() }],
    }
}

fn engine() -> (tempfile::TempDir, Engine) {
    let dir = tempfile::tempdir().unwrap();
    let e = Engine::load(dir.path().join("state.json"));
    (dir, e)
}

#[test]
fn one_minute_session_blocks_then_releases_automatically() {
    let (_d, mut e) = engine();
    let hosts = MemHosts::new(true);
    let mut procs = FakeProcs::default();
    procs.running = vec![
        ProcessInfo { pid: 10, name: "Discord.exe".into() },
        ProcessInfo { pid: 11, name: "code.exe".into() },
    ];

    let s = e.start(plan(1, false), T0).unwrap();
    assert_eq!(s.end_at, T0 + MIN);
    assert_eq!(s.apps[0].name, "discord");

    let r = e.tick(T0 + 1000, &mut procs, &hosts);
    assert!(r.hosts_written);
    assert_eq!(managed_hosts(&hosts.get()), vec!["example.com", "www.example.com"]);
    assert_eq!(procs.killed, vec![10]);
    assert_eq!(r.stopped, vec![("Discord.exe".to_string(), "r2".to_string())]);
    assert!(e.status(T0 + 1000).websites_enforced);

    // Nothing changes on a quiet tick.
    let r = e.tick(T0 + 2000, &mut procs, &hosts);
    assert!(!r.hosts_written && r.stopped.is_empty());

    // At end_at the engine cleans up on its own: no UI involved.
    let r = e.tick(T0 + MIN, &mut procs, &hosts);
    assert!(r.expired && r.hosts_written);
    assert!(!hosts.get().contains(BEGIN));
    assert_eq!(hosts.get(), "127.0.0.1 localhost\n");
    procs.running.push(ProcessInfo { pid: 12, name: "Discord.exe".into() });
    e.tick(T0 + MIN + 1000, &mut procs, &hosts);
    assert_eq!(procs.killed, vec![10], "apps run again after the session");
    assert!(e.status(T0 + MIN).session.is_none());
}

#[test]
fn locked_session_cannot_be_ended_or_replaced_but_can_be_extended() {
    let (_d, mut e) = engine();
    e.start(plan(30, true), T0).unwrap();
    let now = T0 + 5 * MIN;
    assert!(!e.status(now).can_end);
    assert_eq!(e.end(now), Err(EngineError::Locked { until: T0 + 30 * MIN }));
    assert_eq!(e.start(plan(5, false), now).unwrap_err(), EngineError::Locked { until: T0 + 30 * MIN });
    let s = e.extend(15, now).unwrap();
    assert_eq!(s.end_at, T0 + 45 * MIN);
    // After it ends, everything is allowed again.
    assert_eq!(e.end(T0 + 45 * MIN), Err(EngineError::NoSession));
    assert!(e.start(plan(5, false), T0 + 45 * MIN).is_ok());
}

#[test]
fn unlocked_session_can_be_ended_and_replaced() {
    let (_d, mut e) = engine();
    let first = e.start(plan(30, false), T0).unwrap();
    assert!(e.status(T0 + MIN).can_end);
    let second = e.start(plan(10, false), T0 + MIN).unwrap();
    assert_ne!(first.id, second.id);
    assert_eq!(e.end(T0 + 2 * MIN), Ok(()));
    assert_eq!(e.end(T0 + 2 * MIN), Err(EngineError::NoSession));
    assert_eq!(e.extend(5, T0 + 2 * MIN).unwrap_err(), EngineError::NoSession);
}

#[test]
fn locked_session_survives_restart() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("state.json");
    {
        let mut e = Engine::load(&path);
        e.start(plan(60, true), T0).unwrap();
    }
    let mut e = Engine::load(&path);
    assert!(e.status(T0 + MIN).session.unwrap().locked);
    assert!(matches!(e.end(T0 + MIN), Err(EngineError::Locked { .. })));
}

#[test]
fn corrupt_state_file_is_set_aside() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("state.json");
    std::fs::write(&path, "{not json").unwrap();
    let e = Engine::load(&path);
    assert!(e.state().session.is_none());
    assert!(dir.path().join("state.corrupt.json").exists());
}

#[test]
fn validation() {
    let (_d, mut e) = engine();
    let bad = |p: SessionPlan, e: &mut Engine| matches!(e.start(p, T0), Err(EngineError::Invalid { .. }));
    assert!(bad(plan(0, false), &mut e));
    assert!(bad(plan(7 * 24 * 60 + 1, false), &mut e));
    assert!(bad(SessionPlan { hosts: vec![], apps: vec![], ..plan(5, false) }, &mut e));
    let mut inj = plan(5, false);
    inj.hosts[0].host = "a.com\n0.0.0.0 bank.com".into();
    assert!(bad(inj, &mut e));
    let mut sys = plan(5, false);
    sys.apps[0].name = "explorer.exe".into();
    assert!(bad(sys, &mut e));
    assert!(e.extend(0, T0).is_err());
}

#[test]
fn hosts_tampering_is_repaired_and_logged() {
    let (_d, mut e) = engine();
    let hosts = MemHosts::new(true);
    let mut procs = FakeProcs::default();
    e.start(plan(30, false), T0).unwrap();
    e.tick(T0 + 1000, &mut procs, &hosts);
    // User deletes our section by hand.
    *hosts.content.borrow_mut() = "127.0.0.1 localhost\n".into();
    let r = e.tick(T0 + 2000, &mut procs, &hosts);
    assert!(r.hosts_repaired && r.hosts_written);
    assert_eq!(managed_hosts(&hosts.get()).len(), 2);
    let log = &e.state().bypass_log;
    assert_eq!(log.last().unwrap().kind, BypassKind::HostsTampered);
    assert_eq!(log.last().unwrap().rule_id, None);
}

#[test]
fn starting_a_new_session_is_not_mistaken_for_tampering() {
    let (_d, mut e) = engine();
    let hosts = MemHosts::new(true);
    let mut procs = FakeProcs::default();
    e.start(plan(30, false), T0).unwrap();
    e.tick(T0 + 1000, &mut procs, &hosts);
    let mut other = plan(30, false);
    other.hosts = vec![HostTarget { host: "news.com".into(), rule_id: "r9".into() }];
    e.start(other, T0 + 2000).unwrap();
    let r = e.tick(T0 + 3000, &mut procs, &hosts);
    assert!(r.hosts_written && !r.hosts_repaired);
    assert_eq!(managed_hosts(&hosts.get()), vec!["news.com"]);
}

#[test]
fn without_admin_apps_are_still_blocked_and_error_is_reported() {
    let (_d, mut e) = engine();
    let hosts = MemHosts::new(false);
    let mut procs = FakeProcs { running: vec![ProcessInfo { pid: 5, name: "discord".into() }], killed: vec![] };
    e.start(plan(30, false), T0).unwrap();
    let r = e.tick(T0 + 1000, &mut procs, &hosts);
    assert_eq!(r.hosts_error.as_deref(), Some("Website blocking needs administrator rights."));
    assert_eq!(procs.killed, vec![5]);
    let st = e.status(T0 + 1000);
    assert!(!st.websites_enforced);
    assert!(st.hosts_error.is_some());
    assert_eq!(st.bypass_attempts, 1);
}

#[test]
fn leftover_section_from_a_crash_is_cleaned_when_idle() {
    let (_d, mut e) = engine();
    let hosts = MemHosts::new(true);
    *hosts.content.borrow_mut() = lull_engine::hosts::render("127.0.0.1 localhost\n", &["stale.com".into()]);
    let r = e.tick(T0, &mut FakeProcs::default(), &hosts);
    assert!(r.hosts_written && !r.expired);
    assert_eq!(hosts.get(), "127.0.0.1 localhost\n");
}

#[test]
fn protected_processes_are_never_killed() {
    let (_d, mut e) = engine();
    let mut procs = FakeProcs { running: vec![ProcessInfo { pid: 4, name: "explorer.exe".into() }], killed: vec![] };
    let mut p = plan(30, false);
    p.apps = vec![AppTarget { name: "steam".into(), rule_id: "r".into() }];
    e.start(p, T0).unwrap();
    e.tick(T0 + 1, &mut procs, &MemHosts::new(true));
    assert!(procs.killed.is_empty());
}

#[test]
fn bypass_log_is_capped() {
    let (_d, mut e) = engine();
    e.start(plan(30, false), T0).unwrap();
    let hosts = MemHosts::new(true);
    for i in 0..600u32 {
        let mut procs = FakeProcs { running: vec![ProcessInfo { pid: i, name: "discord".into() }], killed: vec![] };
        e.tick(T0 + 1000 + u64::from(i), &mut procs, &hosts);
    }
    assert_eq!(e.state().bypass_log.len(), 500);
}

/// Real file + real process: proves the OS-facing pieces work, not just the fakes.
#[cfg(unix)]
#[test]
fn real_hosts_file_and_real_process() {
    use lull_engine::apps::SystemProcesses;
    let dir = tempfile::tempdir().unwrap();
    let hosts_path = dir.path().join("hosts");
    std::fs::write(&hosts_path, "127.0.0.1 localhost\n").unwrap();
    let hosts = FileHosts { path: hosts_path.clone() };
    assert!(hosts.writable());

    // A uniquely named copy of `sleep` so we only ever stop our own child.
    let bin = dir.path().join("lull-test-dummy");
    std::fs::copy("/bin/sleep", &bin).unwrap();
    let mut child = std::process::Command::new(&bin).arg("30").spawn().unwrap();

    let (_d, mut e) = engine();
    let mut p = plan(1, false);
    p.apps = vec![AppTarget { name: "lull-test-dummy".into(), rule_id: "dummy".into() }];
    let now = lull_engine::engine::now_ms();
    e.start(p, now).unwrap();
    let mut procs = SystemProcesses::default();
    let r = e.tick(now + 10, &mut procs, &hosts);
    assert_eq!(r.stopped.len(), 1, "{r:?}");
    let status = child.wait().unwrap();
    assert!(!status.success(), "dummy process should have been killed");
    assert!(std::fs::read_to_string(&hosts_path).unwrap().contains("0.0.0.0 example.com"));

    e.tick(now + MIN, &mut procs, &hosts);
    assert_eq!(std::fs::read_to_string(&hosts_path).unwrap(), "127.0.0.1 localhost\n");
}
