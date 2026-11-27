//! Pure hosts-file rewriting. Our entries live between two marker lines; everything else in
//! the file is preserved byte-for-byte (including CRLF line endings on Windows).

pub const BEGIN: &str = "# >>> focus-blocker managed section (removed automatically when your session ends) >>>";
pub const END: &str = "# <<< focus-blocker managed section <<<";

/// Valid DNS hostname: letters, digits, hyphens and dots; no leading/trailing dot or hyphen
/// per label. This also guarantees nothing can inject extra lines into the hosts file.
pub fn is_valid_host(host: &str) -> bool {
    if host.is_empty() || host.len() > 253 {
        return false;
    }
    host.split('.').all(|label| {
        !label.is_empty()
            && label.len() <= 63
            && !label.starts_with('-')
            && !label.ends_with('-')
            && label.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
    }) && host.contains('.')
}

fn newline_of(content: &str) -> &'static str {
    if content.contains("\r\n") {
        "\r\n"
    } else {
        "\n"
    }
}

/// Remove our managed section (if any). Idempotent.
pub fn strip(content: &str) -> String {
    let nl = newline_of(content);
    let mut out: Vec<&str> = Vec::new();
    let mut inside = false;
    for line in content.split(nl) {
        let t = line.trim_end_matches('\r');
        if t == BEGIN {
            inside = true;
            continue;
        }
        if t == END && inside {
            inside = false;
            continue;
        }
        if !inside {
            out.push(line);
        }
    }
    // A BEGIN with no END (truncated file): we dropped everything after it, which is only ever
    // our own entries because we always append the section at the end of the file.
    out.join(nl)
}

/// File content with exactly `hosts` in our managed section (or no section if empty).
pub fn render(content: &str, hosts: &[String]) -> String {
    let nl = newline_of(content);
    let mut base = strip(content);
    if hosts.is_empty() {
        return base;
    }
    while base.ends_with(nl) {
        base.truncate(base.len() - nl.len());
    }
    let mut out = base;
    if !out.is_empty() {
        out.push_str(nl);
    }
    out.push_str(BEGIN);
    out.push_str(nl);
    for h in hosts {
        // Both IPv4 and IPv6 so dual-stack browsers can't slip through.
        out.push_str(&format!("0.0.0.0 {h}{nl}:: {h}{nl}"));
    }
    out.push_str(END);
    out.push_str(nl);
    out
}

/// The hostnames currently inside our section.
pub fn managed_hosts(content: &str) -> Vec<String> {
    let mut inside = false;
    let mut out = Vec::new();
    for line in content.lines() {
        let t = line.trim();
        if t == BEGIN {
            inside = true;
        } else if t == END {
            inside = false;
        } else if inside {
            if let Some(h) = t.strip_prefix("0.0.0.0 ") {
                out.push(h.trim().to_string());
            }
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    const ORIGINAL: &str = "127.0.0.1 localhost\n::1 localhost\n";

    #[test]
    fn render_appends_section_and_strip_restores_original() {
        let hosts = vec!["example.com".to_string(), "www.example.com".to_string()];
        let out = render(ORIGINAL, &hosts);
        assert!(out.starts_with(ORIGINAL.trim_end()));
        assert!(out.contains("0.0.0.0 example.com\n:: example.com\n"));
        assert_eq!(managed_hosts(&out), hosts);
        assert_eq!(strip(&out), ORIGINAL.trim_end().to_string() + "\n");
    }

    #[test]
    fn render_is_idempotent_and_replaces_previous_section() {
        let a = render(ORIGINAL, &["a.com".into()]);
        let b = render(&a, &["b.com".into()]);
        assert_eq!(managed_hosts(&b), vec!["b.com"]);
        assert_eq!(render(&b, &["b.com".into()]), b);
        assert_eq!(b.matches(BEGIN).count(), 1);
    }

    #[test]
    fn empty_hosts_means_no_section() {
        let a = render(ORIGINAL, &["a.com".into()]);
        assert!(!render(&a, &[]).contains(BEGIN));
    }

    #[test]
    fn preserves_crlf() {
        let win = "127.0.0.1 localhost\r\n# comment\r\n";
        let out = render(win, &["a.com".into()]);
        assert!(!out.replace("\r\n", "").contains('\n'), "found a bare LF: {out:?}");
        assert_eq!(strip(&out), "127.0.0.1 localhost\r\n# comment\r\n");
    }

    #[test]
    fn strip_handles_truncated_section_and_empty_file() {
        let broken = format!("127.0.0.1 localhost\n{BEGIN}\n0.0.0.0 a.com\n");
        assert_eq!(strip(&broken), "127.0.0.1 localhost");
        assert_eq!(render("", &["a.com".into()]), format!("{BEGIN}\n0.0.0.0 a.com\n:: a.com\n{END}\n"));
    }

    #[test]
    fn host_validation_blocks_injection() {
        for ok in ["example.com", "www.ex-ample.co.uk", "a1.b2"] {
            assert!(is_valid_host(ok), "{ok}");
        }
        for bad in ["", "localhost", "a.com\n0.0.0.0 b.com", "a .com", "-a.com", "a..com", "A.com", "*.a.com", "a.com.", "é.com"] {
            assert!(!is_valid_host(bad), "{bad:?}");
        }
        assert!(!is_valid_host(&format!("{}.com", "a".repeat(64))));
        assert!(!is_valid_host(&format!("{}.com", "a.".repeat(130))));
    }
}
