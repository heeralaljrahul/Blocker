//! Desktop enforcement engine.
//!
//! The UI (TypeScript, `@app/core`) compiles blocklists into a [`SessionPlan`]: exact hostnames
//! for the hosts file and process names to stop. This crate owns everything after that:
//! persisting the session, enforcing Locked Mode, rewriting the hosts file, stopping blocked
//! apps, and cleaning up at `end_at` — independent of whether the window is open.
//!
//! Privacy: nothing here records URLs or browsing history. Bypass attempts log the rule id only.

pub mod apps;
pub mod engine;
pub mod hosts;
pub mod session;

pub use engine::{Engine, EngineError, Status, TickReport};
pub use session::{ActiveSession, AppTarget, HostTarget, SessionPlan};
