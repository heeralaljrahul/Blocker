# Desktop platform notes

The desktop app (Tauri 2) blocks two things during a session:

| What | How | Needs |
|---|---|---|
| **Websites** | Writes `0.0.0.0` / `::` entries for each blocked hostname into the OS **hosts file**, between two marker lines, then flushes the DNS cache. Removed automatically when the session ends. | Permission to write the hosts file (administrator on Windows, root on macOS/Linux) |
| **Apps** | Every second, lists running processes and stops any whose executable name is on an active blocklist. | Nothing special for apps the user started; system processes are protected and never stopped |

Enforcement runs on a background thread in the Rust process, not in the UI. Sessions start, are enforced, and end on time while the window is closed (the app lives in the system tray).

## Windows (primary target)

- **Hosts file:** `%SystemRoot%\System32\drivers\etc\hosts`. Only administrators can write it. Without admin the app still blocks **apps** and shows a "Restart as administrator" banner, which relaunches the app through a UAC prompt.
- **DNS cache:** flushed with `ipconfig /flushdns` after each change. Browsers keep their own short DNS cache, so a tab already open on a blocked site may load for up to ~1 minute; new tabs and reloads after that are blocked.
- **Browsers with "Secure DNS" (DNS-over-HTTPS):** browsers generally still consult the hosts file before using DoH, but this varies by browser, version and policy and has **not been verified on a real Windows machine yet** (TODO). If a blocked site still loads, check the browser's secure-DNS setting; the browser extension (later phase) closes this gap.
- **App names:** use the executable name from Task Manager → Details (e.g. `Discord.exe`, `steam.exe`). Matching ignores case and the `.exe` suffix.
- **Antivirus / Defender:** some security tools watch the hosts file and may warn about or revert changes. Our entries sit between clearly labelled markers.
- **Unsigned installer:** CI builds are not code-signed, so SmartScreen shows "Windows protected your PC". Click *More info → Run anyway*. Code signing is a Phase 5 task.
- **Locked Mode and quitting:** the tray's *Quit* is refused during a locked session, and an unlocked session is ended (and cleaned up) on quit. Killing the process in Task Manager stops app blocking, but the hosts entries stay until the session's end time. On next launch the session is restored. Turn on *Open when I sign in* so it comes back after a reboot.

## macOS

Builds and runs (same code paths). Writing `/etc/hosts` needs root; there is no built-in elevation flow yet, so for now website blocking only works if the app is started with `sudo`. A proper fix is a privileged helper (`SMJobBless` / `SMAppService`) — Phase 4. DNS is flushed with `dscacheutil -flushcache` + `killall -HUP mDNSResponder`. App blocking works for apps the user launched.

## Linux

Builds and runs; this is where the end-to-end tests were run. Needs root to write `/etc/hosts`. DNS flush uses `resolvectl flush-caches` when systemd-resolved is present. The single-instance guard needs a D-Bus session bus.

## What the hosts-file approach can't do

These rules are reported in the UI as "can't be enforced by the desktop app" and are skipped. Nothing pretends to block them.

- **Wildcard subdomains** (`*.example.com`): the hosts file has no wildcards. Plain domains are expanded to the domain plus common subdomains (`www`, `m`, `mobile`, `app`, `web`).
- **Page-level rules** (`reddit.com/r/*`): the hosts file only sees hostnames.
- **Allow-only mode** ("block everything except…"): needs the browser extension, or the Phase 4 local DNS/proxy approach.
- **Offline Mode** (block the whole internet): needs OS firewall rules (`netsh advfirewall` on Windows). Phase 4.

## Privacy

The app makes no network requests. It never records URLs or window titles. The bypass log stores only a timestamp, the kind of attempt (`appLaunched`, `hostsTampered`) and the rule id.
