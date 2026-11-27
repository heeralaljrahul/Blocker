import { useState } from "react";
import { PRESETS, normalizeAppName, parseRuleInput, presetRules, type Blocklist, type Rule } from "@app/core";

/** Identity of a rule for de-duplication: "Discord.exe" and "discord" are the same app. */
const ruleKey = (r: Pick<Rule, "kind" | "pattern">) => `${r.kind === "app" ? "app" : "web"}:${r.kind === "app" ? normalizeAppName(r.pattern) : r.pattern.toLowerCase()}`;
import { newId } from "../lib/store";
import { plural } from "../lib/format";
import { AppIcon, CheckIcon, GlobeIcon, PlusIcon, XIcon } from "./Icons";

interface Props {
  lists: Blocklist[];
  save: (l: Blocklist) => void;
  remove: (id: string) => void;
  sessionRunning: boolean;
}

export function Blocklists({ lists, save, remove, sessionRunning }: Props) {
  const [activeId, setActiveId] = useState<string | null>(lists[0]?.id ?? null);
  const active = lists.find((l) => l.id === activeId) ?? lists[0] ?? null;

  const create = () => {
    const l: Blocklist = { id: newId("bl"), name: `List ${lists.length + 1}`, mode: "block", rules: [] };
    save(l);
    setActiveId(l.id);
  };

  return (
    <section aria-labelledby="lists-heading" className="panel">
      <div className="flex items-center justify-between gap-3">
        <h2 id="lists-heading" className="font-display text-3xl">
          Blocklists
        </h2>
        <button type="button" className="btn-ghost" onClick={create}>
          <PlusIcon className="h-4 w-4" /> New list
        </button>
      </div>

      <div role="tablist" aria-label="Your blocklists" className="mt-4 flex flex-wrap gap-2">
        {lists.map((l) => (
          <button
            key={l.id}
            role="tab"
            type="button"
            aria-selected={active?.id === l.id}
            onClick={() => setActiveId(l.id)}
            className={active?.id === l.id ? "chip-on" : "chip-off"}
          >
            {l.name}
          </button>
        ))}
      </div>

      {sessionRunning && <p className="mt-3 text-sm text-moss">Changes apply to your next session.</p>}

      {active ? (
        <Editor key={active.id} list={active} save={save} onDelete={() => { remove(active.id); setActiveId(null); }} />
      ) : (
        <p className="mt-6 text-moss">No blocklists yet.</p>
      )}
    </section>
  );
}

function Editor({ list, save, onDelete }: { list: Blocklist; save: (l: Blocklist) => void; onDelete: () => void }) {
  const [input, setInput] = useState("");
  const [kind, setKind] = useState<"site" | "app">("site");
  const [error, setError] = useState<string | null>(null);

  const update = (patch: Partial<Blocklist>) => save({ ...list, ...patch });
  const has = (r: Pick<Rule, "kind" | "pattern">) => list.rules.some((x) => ruleKey(x) === ruleKey(r));

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const entries = input.split(/[\s,]+/).filter(Boolean);
    const added: Rule[] = [];
    for (const entry of entries) {
      const parsed = parseRuleInput(entry, kind === "app");
      if (!parsed || (kind === "app") !== (parsed.kind === "app")) {
        setError(kind === "app" ? `"${entry}" doesn't look like an app name (e.g. Discord.exe).` : `"${entry}" doesn't look like a website (e.g. youtube.com).`);
        return;
      }
      if (!has(parsed) && !added.some((a) => ruleKey(a) === ruleKey(parsed))) added.push({ id: newId("r"), ...parsed });
    }
    update({ rules: [...list.rules, ...added] });
    setInput("");
    setError(null);
  };

  const togglePreset = (presetId: string) => {
    const preset = PRESETS.find((p) => p.id === presetId)!;
    const rules = presetRules(preset, newId(presetId));
    const all = rules.every(has);
    update({
      rules: all
        ? list.rules.filter((r) => !rules.some((p) => ruleKey(p) === ruleKey(r)))
        : [...list.rules, ...rules.filter((r) => !has(r))],
    });
  };

  const sites = list.rules.filter((r) => r.kind !== "app");
  const apps = list.rules.filter((r) => r.kind === "app");

  return (
    <div className="mt-5 space-y-6">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="block">
          <span className="label">Name</span>
          <input className="field mt-1.5" value={list.name} maxLength={80} onChange={(e) => update({ name: e.target.value })} onBlur={(e) => !e.target.value.trim() && update({ name: "Untitled" })} />
        </label>
        <div role="radiogroup" aria-label="Mode" className="flex rounded-pill bg-cream p-1">
          {(["block", "allow"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={list.mode === m}
              onClick={() => update({ mode: m })}
              className={`min-h-[36px] rounded-pill px-3 text-sm font-semibold ${list.mode === m ? "bg-forest text-cream" : "text-forest hover:bg-sage"}`}
            >
              {m === "block" ? "Block these" : "Allow only these"}
            </button>
          ))}
        </div>
      </div>
      {list.mode === "allow" && (
        <p className="-mt-3 text-sm text-moss">Allow-only mode blocks every website except the ones listed. It needs the browser extension, so the desktop app skips it for now.</p>
      )}

      <form onSubmit={add} className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <div role="radiogroup" aria-label="What to add" className="flex rounded-pill bg-cream p-1">
            {(["site", "app"] as const).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-pill px-3 text-sm font-semibold ${kind === k ? "bg-forest text-cream" : "hover:bg-sage"}`}>
                {k === "site" ? <GlobeIcon className="h-4 w-4" /> : <AppIcon className="h-4 w-4" />}
                {k === "site" ? "Website" : "App"}
              </button>
            ))}
          </div>
          <div className="flex min-w-[14rem] flex-1 gap-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">{kind === "site" ? "Website address" : "App name"}</span>
              <input
                className="field"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={kind === "site" ? "e.g. youtube.com, reddit.com" : "e.g. Discord.exe, steam"}
                aria-invalid={!!error}
                aria-describedby={error ? "add-error" : undefined}
              />
            </label>
            <button type="submit" className="btn-primary" disabled={!input.trim()}>
              Add
            </button>
          </div>
        </div>
        {error && (
          <p id="add-error" role="alert" className="text-sm text-coral-ink">
            {error}
          </p>
        )}
        {kind === "app" && !error && <p className="text-sm text-moss">Use the program's file name — find it in Task Manager → Details.</p>}
      </form>

      <div>
        <h3 className="label">Categories</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const on = presetRules(p, "x").every(has);
            return (
              <li key={p.id}>
                <button type="button" aria-pressed={on} onClick={() => togglePreset(p.id)} className={on ? "chip-on" : "chip-off"} title={p.description}>
                  {on ? <CheckIcon className="h-4 w-4" /> : <PlusIcon className="h-4 w-4" />}
                  {p.name}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <RuleGroup title={`Websites · ${sites.length}`} icon={<GlobeIcon className="h-4 w-4" />} rules={sites} onRemove={(id) => update({ rules: list.rules.filter((r) => r.id !== id) })} />
      <RuleGroup title={`Apps · ${apps.length}`} icon={<AppIcon className="h-4 w-4" />} rules={apps} onRemove={(id) => update({ rules: list.rules.filter((r) => r.id !== id) })} />

      <div className="flex justify-end border-t border-sage-deep pt-4">
        <button
          type="button"
          className="btn-ghost text-coral-ink"
          onClick={() => {
            if (window.confirm(`Delete "${list.name}"? This can't be undone.`)) onDelete();
          }}
        >
          Delete list
        </button>
      </div>
    </div>
  );
}

function RuleGroup({ title, icon, rules, onRemove }: { title: string; icon: React.ReactNode; rules: Rule[]; onRemove: (id: string) => void }) {
  if (rules.length === 0) return null;
  return (
    <div>
      <h3 className="label flex items-center gap-1.5">
        {icon}
        {title}
      </h3>
      <ul className="mt-2 flex flex-wrap gap-2" aria-label={title}>
        {rules.map((r) => (
          <li key={r.id} className="inline-flex items-center gap-1 rounded-pill bg-cream py-1 pl-3 pr-1 text-sm">
            {r.pattern}
            <button type="button" onClick={() => onRemove(r.id)} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-sage-deep" aria-label={`Remove ${r.pattern}`}>
              <XIcon className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
      <span className="sr-only">{plural(rules.length, "rule")}</span>
    </div>
  );
}
