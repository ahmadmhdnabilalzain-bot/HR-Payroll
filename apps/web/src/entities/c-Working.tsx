import { useState } from "react";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { rateLabel, sourceOf } from "./c-recharge";
import type { C } from "./c-use";
import { ForeignMoney } from "./ForeignMoney";
import type { Converted } from "./money";
import s from "./moves.module.css";

/**
 * "How this is worked out" for one converted amount: the agreed
 * amount, the rate of each currency (dirhams for one unit) with its
 * date, row and source, the formula, and the half up rounding.
 */
export function Working(p: { w: Converted; c: C }) {
  const { w, c } = p;
  const { say } = c;
  const [open, setOpen] = useState(false);
  const row = (ccy: string, micro: bigint, id: string | null, key: string) => (
    <li key={key}>
      {say("c.x.from", { ccy, rate: rateLabel(micro) })}
      <br />
      <span className={s.muted}>
        {id === null ? say("c.x.noRow") : say("c.x.row", { row: id,
          source: sourceOf(c.e, id) })}
      </span>
    </li>);
  return (
    <>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => setOpen(true)}>{say("c.x.open")}</button>
      <Drawer open={open} onClose={() => setOpen(false)}
        title={say("c.x.title")}
        lede={say("c.x.date", { date: c.day(w.date) })}>
        {w.from === w.to ? <p>{say("c.x.same")}</p> : (
          <>
            <p className={s.line}>{say("c.x.agreed")}:{" "}
              <ForeignMoney minor={w.foreign} ccy={w.from} /></p>
            <ul className={s.plain}>
              {row(w.from, w.fromRate, w.fromRow, "f")}
              {row(w.to, w.toRate, w.toRow, "t")}
            </ul>
            <p className={s.muted}>{say("c.x.formula")}</p>
            <p className={s.muted}>{say("c.x.round")}</p>
            <p className={s.line}>{say("c.x.result", { ccy: w.to })}:{" "}
              <ForeignMoney minor={w.base} ccy={w.to} /></p>
          </>
        )}
      </Drawer>
    </>
  );
}
