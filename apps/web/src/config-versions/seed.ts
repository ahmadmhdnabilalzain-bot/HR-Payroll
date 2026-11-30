import {
  appendVersion,
  PACKS,
  resolvePack,
  startHistory,
  type Json,
  type VersionHistory,
} from "@payroll/tenant";

type Obj = { [k: string]: Json };

/**
 * The demo's history for the demo company: the real pack resolved
 * through its layers (base, bank sector, client), then fictional edits
 * to words, a locked setting and two modules. Pure; the names and the
 * days are given. Rolling back is shown as a check only.
 */
export function seedHistory(hr: string, gm: string): VersionHistory {
  const r = resolvePack(PACKS["zarqan"]!);
  if (!r.ok) throw new Error("the demo pack does not resolve");
  const final = JSON.parse(JSON.stringify(r.config)) as Obj;
  const step = (...f: ((c: Obj) => void)[]): Json => {
    const c = JSON.parse(JSON.stringify(final)) as Obj;
    f.forEach((x) => x(c));
    return c;
  };
  const words = (c: Obj, v: string): void => {
    (c["words"] as Obj)["hq"] = v;
  };
  const idle = (c: Obj, n: number): void => {
    (c["security"] as Obj)["sessionIdleMinutes"] = n;
  };
  const mod = (c: Obj, id: string, on: boolean): void => {
    const m = (c["modules"] ?? {}) as Obj;
    m[id] = { enabled: on, flags: {}, settings: {} };
    c["modules"] = m;
  };
  const rows: { config: Json; who: string; when: string;
    reason: string }[] = [
    { who: hr, when: "2026-08-03", reason: "First setup from the company " +
      "layers", config: step((c) => words(c, "Main office"),
      (c) => idle(c, 5)) },
    { who: hr, when: "2026-08-24", reason: "Idle time-out set to 8 " +
      "minutes", config: step((c) => words(c, "Main office"),
      (c) => idle(c, 8)) },
    { who: gm, when: "2026-09-15", reason: "Documents read switched on",
      config: step((c) => words(c, "Main office"), (c) => idle(c, 8),
        (c) => mod(c, "docread", true)) },
    { who: hr, when: "2026-10-12", reason: "Head office wording",
      config: step((c) => idle(c, 8), (c) => mod(c, "docread", true)) },
    { who: hr, when: "2026-11-02", reason: "Warnings switched on",
      config: step((c) => idle(c, 8), (c) => mod(c, "docread", true),
        (c) => mod(c, "warnings", true)) },
  ];
  const [first, ...rest] = rows;
  const s = startHistory(first!);
  if (!s.ok) throw new Error(s.problems.join(" "));
  let h: VersionHistory = s.value;
  for (const row of rest) {
    const o = appendVersion(h, row);
    if (!o.ok) throw new Error(o.problems.join(" "));
    h = o.value;
  }
  return h;
}
