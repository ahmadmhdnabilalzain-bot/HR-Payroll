import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { flagCounts, mayReadFlags, type PersonFlag } from "./flags";
import { shortItemId } from "./notes";
import { flagWord, RedFlag, useAccountPolicyText, useFlags }
  from "./RedFlag";
import { useDemo } from "../demo/state";
import s from "./flags.module.css";

function where(f: PersonFlag): string {
  switch (f.kind) {
    case "no-account":
    case "invalid-account": return hrefOf("pay-run", "fix");
    case "unjustified": return hrefOf("absence", "person", f.employeeId);
    case "below-standard": return itemHref("shortfall",
      shortItemId(f.employeeId, f.dates[0] ?? ""));
  }
}

/**
 * Everyone with a red flag, one line per person, for HR (the
 * Attendance page and the pay checks). The count in the heading is the
 * number of lines: both come from `useFlags`. `kinds` limits the panel
 * to the flags that belong on that page.
 */
export function FlagPanel(p: { kinds: readonly PersonFlag["kind"][];
  title?: string }) {
  const { t } = useLocale();
  const { state } = useDemo();
  const all = useFlags();
  const policy = useAccountPolicyText();
  if (!mayReadFlags(state.role) && state.role !== "gm") return null;
  const rows = all.map((x) => ({ ...x, flags: x.flags.filter((f) =>
    p.kinds.includes(f.kind)) })).filter((x) => x.flags.length > 0);
  const n = flagCounts(all);
  if (rows.length === 0) return null;
  return (
    <section className={s.panel} aria-labelledby="flags-title"
      data-testid="flag-panel">
      <h2 id="flags-title" className={s.panelTitle}>
        {p.title ?? t("flags.panelTitle")} ({rows.length})</h2>
      <ul className={s.list}>
        {rows.map((x) => (
          <li key={x.employeeId} className={s.row}>
            <a className={s.name}
              href={hrefOf("people", x.employeeId)}>{x.name}</a>
            {x.flags.map((f) => (
              <a key={f.kind} href={where(f)}>
                <RedFlag>{flagWord(t, f)}</RedFlag></a>))}
          </li>))}
      </ul>
      {p.kinds.includes("no-account") && (n["no-account"] +
        n["invalid-account"]) > 0 && (
        <p className={s.note}>{policy}</p>)}
    </section>
  );
}
