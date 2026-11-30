import { count, money, text, type Explanation, type ExplainStep }
  from "../../components/explain/types";
import type { Fils } from "@payroll/engine";
import { type Picture, type Row } from "./model";
import type { Say } from "./words";

const SCOPE = "expl.scope";

const rule = (say: Say, key: string) => ({ text: say(key),
  status: "unsourced" as const, statusLabel: say("expl.status"),
  citation: null });

function common(say: Say, p: Picture): Explanation["inputs"] {
  return [
    { label: say("expl.target"), value: money(p.target!),
      from: say("expl.targetFrom") },
    { label: say("expl.team"), value: count(p.totalCapacity,
      say("expl.count", { n: p.totalCapacity })),
    from: say("expl.from") }];
}

/** The arithmetic of one person's share, line by line. */
export function rowExplain(say: Say, p: Picture, r: Row): Explanation {
  const total = p.totalCapacity;
  const steps: ExplainStep[] = [
    { text: say("expl.capLine", { work: r.workDays, leave: r.leaveDays,
      cap: r.capacity }), value: count(r.capacity,
      say("expl.count", { n: r.capacity })) },
    { text: say("expl.calc", { cap: r.capacity, total }),
      value: money(r.base), op: "add" },
    { text: say("expl.remainder", { rem: String(r.remainder), total }) },
    { text: say("expl.extra"), value: money(r.extra), op: "add" },
    { text: say("expl.shareLine"), value: money(r.share), op: "total" }];
  return { id: `quota:row:${r.id}`, title: say("expl.rowTitle"),
    subject: r.name, summary: say("expl.rowSummary"),
    result: { label: say("expl.shareLine"), value: money(r.share) },
    inputs: [...common(say, p),
      { label: say("expl.days"), value: count(r.workDays,
        say("expl.count", { n: r.workDays })), from: say("expl.from") },
      { label: say("expl.leave"), value: count(r.leaveDays,
        say("expl.count", { n: r.leaveDays })), from: say("expl.from") },
      { label: say("expl.cap"), value: count(r.capacity,
        say("expl.count", { n: r.capacity })), from: say("expl.from") }],
    rules: [rule(say, "expl.rule1"), rule(say, "expl.rule2")], steps,
    notComputed: [], scope: say(SCOPE) };
}

/** Every share added to the target, and who got the leftover fils. */
export function totalExplain(say: Say, p: Picture): Explanation {
  const left = p.rows.filter((r) => r.extra > 0n);
  const bases: ExplainStep[] = p.rows.map((r) => ({
    text: say("expl.base", { name: r.name, cap: r.capacity,
      total: p.totalCapacity }), value: money(r.base), op: "add" as const }));
  const leftFils = left.reduce((n, r) => n + r.extra, 0n) as Fils;
  const steps: ExplainStep[] = [...bases,
    { text: say("expl.left"), value: money(leftFils), op: "add" },
    { text: say("expl.totalLine"), value: money(p.target!), op: "total" },
    { text: left.length === 0 ? say("expl.noExtra")
      : say("expl.order", { names: left.map((r) => r.name).join(", ") }) }];
  return { id: `quota:total:${p.period.key}`, title: say("expl.title"),
    subject: p.period.key, summary: say("expl.summary"),
    result: { label: say("expl.totalLine"), value: money(p.target!) },
    inputs: [...common(say, p), { label: say("expl.cap"),
      value: text(p.rows.map((r) => `${r.name} ${String(r.capacity)}`)
        .join(", ")), from: say("expl.from") }],
    rules: [rule(say, "expl.rule1"), rule(say, "expl.rule2")], steps,
    notComputed: [], scope: say(SCOPE) };
}
