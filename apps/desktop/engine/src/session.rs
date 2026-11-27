use serde::{Deserialize, Serialize};

/// What the UI asks the engine to enforce. Produced by `compileDesktop` in `@app/core`.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct SessionPlan {
    /// Session length in minutes (the engine timestamps start/end itself, so a wrong
    /// client clock can't create a session that's already over or runs for years).
    pub duration_minutes: u32,
    pub locked: bool,
    pub blocklist_names: Vec<String>,
    pub hosts: Vec<HostTarget>,
    pub apps: Vec<AppTarget>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct HostTarget {
    pub host: String,
    pub rule_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct AppTarget {
    pub name: String,
    pub rule_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ActiveSession {
    pub id: String,
    /// Epoch milliseconds.
    pub start_at: u64,
    pub end_at: u64,
    pub locked: bool,
    pub blocklist_names: Vec<String>,
    pub hosts: Vec<HostTarget>,
    pub apps: Vec<AppTarget>,
}

impl ActiveSession {
    pub fn is_active(&self, now: u64) -> bool {
        self.start_at <= now && now < self.end_at
    }

    /// Mirrors `canModify` in `@app/core/lock.ts`: a locked session is immutable while active.
    pub fn can_modify(&self, now: u64) -> bool {
        !self.locked || now < self.start_at || now >= self.end_at
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum BypassKind {
    /// A blocked app was launched and stopped.
    AppLaunched,
    /// Our hosts-file section was edited or removed during a session and was restored.
    HostsTampered,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct BypassEvent {
    pub at: u64,
    pub kind: BypassKind,
    /// Rule id only — never a URL or window title.
    pub rule_id: Option<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct PersistedState {
    pub session: Option<ActiveSession>,
    #[serde(default)]
    pub bypass_log: Vec<BypassEvent>,
}
