import { useState } from "react";
import type { PersonRow } from "../demo/data/run-types";
import { hrefOf } from "../demo/route";
import { SignedMoney } from "../payrun/Change";
import { Money } from "../ui/Money";
import { Sheet } from "../ui/templates";
import type { BreakdownLine } from "./breakdown";
import s from "./netchange.module.css";

/** The record a line is kept on, where one has its own page. */
function recordFor(l: BreakdownLine, personId: string):
  { href: string; label: string } | null {
  if (l.kind === "loan") return { href: hrefOf("pay-run", "loans"),
    label: "Open loans" };
  if (l.kind === "basic") return { href: hrefOf("pay-run", "revisions"),
    label: "Open salary revisions" };
  if (l.kind === "overtime" || l.kind === "rest-day" ||
    l.kind === "holiday") return { href: hrefOf("people", personId),
    label: "Open profile" };
  return l.side === "earning" ? { href: hrefOf("people", personId),
    label: "Open profile" } : null;
}

/** "See what changed": a pill that opens the plain-English reasons. */
export function SeeChanged(p: { row: PersonRow; month: string }) {
  const [open, setOpen] = useState(false);
  const r = p.row;
  if (r.prevNet === null || r.change === 0n || r.breakdown === null) {
    return null;
  }
  return (
    <>
      <button type="button" className={s.pill} aria-haspopup="dialog"
        onClick={() => setOpen(true)}>
        See what changed
        <span className="visually-hidden"> for {r.name}</span>
      </button>
      <Sheet open={open} title={`${r.name}: what changed in net pay`}
        onClose={() => setOpen(false)}>
        <div className={s.body}>
          <p className={s.lead}>
            Net pay is <Money value={r.net} size="sm" /> against{" "}
            <Money value={r.prevNet} size="sm" /> in {p.month}. These
            are the lines that moved, from this month's payslip and last
            month's.
          </p>
          <ul className={s.list}>
            {r.breakdown.map((l) => {
              const rec = recordFor(l, r.id);
              return (
                <li key={`${l.kind}${l.words}`} className={s.item}>
                  <span className={s.what}>
                    <strong>{l.words}</strong>
                    <span className={s.sub}>
                      {l.before === 0n ? "New this month"
                        : l.now === 0n ? "Not paid this month"
                          : `Was ${l.side === "earning" ? "paid" : "taken"} ` +
                          "last month too, at a different amount"}
                    </span>
                  </span>
                  <SignedMoney value={l.effect} />
                  {rec !== null && (
                    <a className={s.link} href={rec.href}>{rec.label}</a>
                  )}
                </li>
              );
            })}
          </ul>
          <p className={s.sub}>
            Together they make the change in net pay, to the fils.
          </p>
        </div>
      </Sheet>
    </>
  );
}
