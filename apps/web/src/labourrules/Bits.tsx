import { useState, type ReactNode } from "react";
import type { RuleStatus, TraceLine } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { SectionHeader, StatusChip } from "../ui/kit";
import { Drawer } from "../ui/Drawer";
import { rulesUsed, type RuleRow } from "./model";
import { useLr } from "./use";
import type { Key } from "./words";
import s from "./labourrules.module.css";

const STATUS: Record<RuleStatus, Key> = { official: "stOfficial",
  secondary: "stSecondary", convention: "stConvention",
  hypothetical: "stHypothetical", unsourced: "stUnsourced" };

/** A rule's value as text: a "Fils" rule reads as an amount. */
function valueOf(o: ReturnType<typeof useLr>, r: RuleRow): string {
  return /Fils$/.test(r.key) && /^\d+$/.test(r.value)
    ? o.money(BigInt(r.value)) : r.value;
}

/** The rules behind a figure: id, value, status and source link. */
export function RulesTable(p: { trace: readonly TraceLine[] }) {
  const o = useLr();
  const rows = rulesUsed(p.trace);
  if (rows.length === 0) return <p className={s.line}>{o.say("exNoRules")}</p>;
  return (
    <section aria-label={o.say("exRules")}>
      <SectionHeader level={3} title={o.say("exRules")} />
      <ul className={s.rules} data-rules="">
        {rows.map((r) => (
          <li key={r.key} className={s.rule} data-rule={r.key}>
            <span><strong>{o.say("exRuleId")}:</strong> {r.key}</span>
            <span><strong>{o.say("exValue")}:</strong> {valueOf(o, r)}
            </span>
            <span><strong>{o.say("exStatus")}:</strong>{" "}
              {o.say(STATUS[r.status as RuleStatus])}</span>
            {r.source !== null && (
              <span><strong>{o.say("exSource")}:</strong>{" "}
                <a href={r.source} target="_blank" rel="noreferrer">
                  {o.say("openSource")}</a> <span dir="ltr">{r.source}
                </span></span>)}
          </li>))}
      </ul>
    </section>
  );
}

/** "Explain" opens a drawer with the plain lines and the rules used. */
export function Why(p: { label: string; title: string;
  lines: readonly string[]; trace: readonly TraceLine[];
  children?: ReactNode }) {
  const { say } = useLr();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        aria-label={`${say("explain")}: ${p.label}`}
        onClick={() => setOpen(true)}>{say("explain")}</button>
      <Drawer open={open} onClose={() => setOpen(false)} title={p.title}
        lede={say("exOwn")}>
        <ul className={s.explain}>
          {p.lines.map((l) => <li key={l}>{l}</li>)}
        </ul>
        {p.children}
        <RulesTable trace={p.trace} />
      </Drawer>
    </>
  );
}

/** A figure the sources do not confirm: the words and the reason. */
export function NotComputed(p: { why: string; lead?: string }) {
  const { say } = useLr();
  return (
    <p className={s.line} data-not-computed="">
      {p.lead !== undefined && `${p.lead}: `}
      <strong>{say("notComputed")}</strong>{". "}
      {say("reasonIs", { why: p.why })}
    </p>
  );
}

/** The four pages of the module, as links under the title. */
export function SubNav(p: { here: "hire" | "exit" | "notice" |
  "reference" }) {
  const { say } = useLr();
  const items = [["hire", say("navHire"), hrefOf("labourrules", "hire")],
    ["exit", say("navExit"), hrefOf("labourrules", "exit")],
    ["notice", say("navNotice"), hrefOf("labourrules", "notice")],
    ["reference", say("navRef"), hrefOf("labourrules", "reference")]] as
    const;
  return (
    <nav className={s.sub} aria-label={say("navLabel")}>
      {items.map(([id, label, href]) => (
        <a key={id} href={href} className={s.subLink}
          {...(id === p.here ? { "aria-current": "page" as const } : {})}>
          {label}</a>))}
    </nav>
  );
}

/** HR and the General manager open these pages; others see Outside. */
export function Guard(p: { children: ReactNode }) {
  const { staff } = useLr();
  return staff ? <>{p.children}</> : <Outside />;
}

/** The booking control of a reminder: the button, or the link. */
export function BookControl(p: { taskId: string | null; label: string;
  onBook(): void }) {
  const o = useLr();
  if (p.taskId !== null) {
    return (
      <p className={s.actions} data-booked="">
        <StatusChip tone="positive">{o.say("bookedTask")}</StatusChip>
        <a className={s.link} href={hrefOf("me", "tasks")}>
          {o.say("openTasks")}</a>
      </p>
    );
  }
  return (
    <p className={s.actions}>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        disabled={!o.may} aria-label={`${o.say("bookTask")}: ${p.label}`}
        onClick={p.onBook}>{o.say("bookTask")}</button>
    </p>
  );
}
