import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { world } from "../payables/world";
import { CURRENT, maySee, periodHref } from "./model";
import { linksIn, paidBatches } from "./payLink";
import { usePayLinkWords } from "./payLinkWords";
import { seatOf } from "../nav/seats";
import s from "./recon.module.css";

/**
 * On the payables statement check: where supplier payments are linked
 * to the bank statement, and how many are. Shown once the month's bank
 * statement is loaded in Pay > Bank reconciliation, and only to those
 * who may see that page (no figure here, only counts).
 */
export function PayLinkNote() {
  const say = usePayLinkWords();
  const { state } = useDemo();
  const batches = useMemo(() => paidBatches(world(state.payables)),
    [state.payables]);
  if (state.recon.loaded[CURRENT] === undefined || batches.length === 0 ||
    !maySee(seatOf(state))) return null;
  const links = linksIn(state.recon.resolutions);
  const n = batches.filter((x) => links.has(x.id)).length;
  return (
    <p className={s.note}>{say("pl.note")}{" "}
      {say("pl.count", { n, total: batches.length })}{" "}
      <a href={periodHref(CURRENT)}>{say("pl.openRecon")}</a></p>
  );
}
