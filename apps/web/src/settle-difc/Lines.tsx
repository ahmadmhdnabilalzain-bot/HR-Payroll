import type { ReactNode } from "react";
import { Explainable } from "../components/explain";
import s from "../pay/pay.module.css";
import { Money } from "../ui/Money";
import { dewsAmount } from "./model";
import { useDifc, type DifcSettle } from "./use";

/**
 * The DIFC lines of a leaver's settlement. `children` is the screen's
 * own mainland gratuity row: it stays as it is unless the employer is
 * in the DIFC and the leaver is an expatriate, when it is replaced.
 * Amounts are drawn by <Money/>, so Hide amounts masks them.
 */
export function GratuityRows(p: { d: DifcSettle; children: ReactNode }) {
  const { d } = p;
  const v = d.view;
  const say = d.say;
  if (v.kind === "off") return <>{p.children}</>;
  if (v.kind === "national") {
    return (
      <>{p.children}
        <li className={s.row} data-line="difc-national">
          <span className={s.rowText}>{say("national")}
            <small>{say("nationalHint", { reason: v.reason })}</small>
          </span>
          <span className={`${s.rowEnd} ${s.muted}`}>
            {say("notComputed")}</span>
        </li></>);
  }
  const dews = dewsAmount(v);
  return (
    <>
      <li className={s.row} data-line="difc-gratuity">
        <span className={s.rowText}>{say("gratuity")}
          <small>{v.exit.gratuity.amount === 0n ? say("gratuityNone")
            : say("gratuityHint")}</small>
        </span>
        <span className={s.rowEnd}>
          <Explainable explanation={d.gratuityWhy}>
            <Money value={v.exit.gratuity.amount} size="sm" />
          </Explainable></span>
      </li>
      <li className={s.row} data-line="difc-mainland">
        <span className={s.rowText}>{say("mainland")}
          <small>{say("mainlandHint")}</small></span>
        <span className={`${s.rowEnd} ${s.muted}`}>{say("notDue")}</span>
      </li>
      <li className={s.row} data-line="difc-dews">
        <span className={s.rowText}>{say("dews")}
          <small>{dews === null || dews === 0n ? say("dewsNone")
            : say("dewsHint")}</small></span>
        <span className={s.rowEnd}>
          {dews === null ? <span className={s.muted}>
            {say("notComputed")}</span> : (
            <Explainable explanation={d.dewsWhy}>
              <Money value={dews} size="sm" />
            </Explainable>)}
        </span>
      </li>
    </>
  );
}

/** A short list of the DIFC lines for a leaver, or nothing when off. */
export function DifcPanel(p: { employeeId: string }) {
  const d = useDifc(p.employeeId);
  if (d.view.kind === "off") return null;
  return (
    <ul className={s.list} aria-label={d.say("gratuity")}>
      <GratuityRows d={d}>{null}</GratuityRows>
    </ul>);
}

/** The one-line note under a leaver in the pay run review. */
export function DifcReviewNote(p: { employeeId: string }) {
  const d = useDifc(p.employeeId);
  if (d.view.kind !== "difc") return null;
  return <Explainable explanation={d.gratuityWhy}>
    {d.say("reviewNote")}</Explainable>;
}
