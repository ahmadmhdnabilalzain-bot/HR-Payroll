import type { ReactNode } from "react";
import { Icon } from "../../ui/Icon";
import s from "../PayRun.module.css";

export interface ChainRow {
  key: string;
  /** "Prepared", "Checked", "Waiting for Finance"... */
  label: string;
  who: string;
  role: string;
  when: string;
  state: "done" | "now" | "later" | "bad";
  /** An Undo or a reason, under the step. */
  extra?: ReactNode;
  /** The step's item page (history, owner, next step) and its words. */
  item?: { href: string; label: string };
}

/**
 * The steps of a sign-off chain, each with who, when and what is
 * waiting: one list shared by the pay run's Finance page and by Other
 * payments, in the pay run's own style (PayRun.module.css).
 */
export function ChainItem(p: { row: ChainRow }) {
  const r = p.row;
  return (
    <li className={s.chainItem} data-state={r.state}>
      <span className={s.chainNode} aria-hidden="true">
        {r.state === "done" ? <Icon name="check" size={14} />
          : r.state === "bad" ? <Icon name="x" size={14} /> : null}
      </span>
      <div className={s.chainText}>
        <p className={s.chainLabel}>{r.label}</p>
        {r.who !== "" && <p className={s.chainWho}>{r.who}</p>}
        {r.role !== "" && <p className={s.chainRole}>{r.role}</p>}
        {r.when !== "" && <p className={s.chainWhen}>{r.when}</p>}
        {r.extra}
        {r.item !== undefined && (
          <a className={s.inlineLink} href={r.item.href}>{r.item.label}</a>)}
      </div>
    </li>
  );
}

export function ChainList(p: { label: string; rows: readonly ChainRow[] }) {
  return (
    <ol className={s.chain} aria-label={p.label}>
      {p.rows.map((r) => <ChainItem key={r.key} row={r} />)}
    </ol>
  );
}
