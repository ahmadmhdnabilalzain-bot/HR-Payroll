import { Drawer } from "../../ui/Drawer";
import { Money } from "../../ui/Money";
import s from "../desk.module.css";
import r from "./remit.module.css";
import { Foreign } from "./Foreign";
import { explainOf, type Priced } from "./model";
import type { Fils } from "@payroll/engine";
import { useWords } from "./words";

export type Pick = { ref: string; kind: "amount" | "converted" };

/**
 * "Why this figure" for the amount to split and the converted amount:
 * the inputs, the rule and the arithmetic line by line. Amounts are
 * <Money/> or <Foreign/>, so Hide amounts masks them here too.
 */
export function Explain(p: { rows: readonly Priced[]; net: Fils | null;
  pick: Pick | null; onClose(): void }) {
  const say = useWords();
  const row = p.pick === null ? undefined
    : p.rows.find((r) => r.split.ref === p.pick?.ref);
  const ex = row === undefined || p.pick === null ? null
    : explainOf(row, p.net, p.pick.kind);
  return (
    <Drawer open={ex !== null} onClose={p.onClose}
      title={say("whyTitle")} {...(ex === null ? {}
        : { lede: say(ex.title) })}>
      {ex !== null && (
        <>
          <ul className={r.lines} aria-label={say("whyTitle")}>
            {ex.lines.map((l, i) => (
              <li key={`${l.key}-${String(i)}`} className={r.line}>
                <span>{say(l.key, l.vars)}</span>
                {l.fils !== undefined && <Money value={l.fils}
                  size={l.total === true ? "md" : "sm"} />}
                {l.other !== undefined && <Foreign code={l.other.code}
                  minor={l.other.minor} />}
              </li>))}
          </ul>
          {ex.rules.map((k) => <p key={k} className={s.basis}>{say(k)}</p>)}
        </>)}
    </Drawer>
  );
}
