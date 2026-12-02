import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useWords as useEmWords } from "../emirati/words";
import { RuleFlag, RulesTable } from "../emirati/Fig";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { reqHref, type ReqView } from "../recruiting/reqs";
import { Explain, ExplainButton, pct } from "./Bits";
import { project, type Side, type WhyNot } from "./emir";
import { useHc } from "./use";
import type { Key, Say } from "./words";
import s from "./hirecost.module.css";

const BAND: Record<Side["band"], Key> = { under20: "bandUnder20",
  mid: "bandMid", large: "bandLarge" };
const WHY: Record<WhyNot, Key> = { "no-pay": "whyNoPay",
  sector: "whySector", "mid-input": "whyMidInput",
  "no-target": "whyNoTarget" };

const shareOf = (x: Side): string | null => x.have === null ||
  x.skilled === 0 ? null : pct(Math.round(x.have * 10000 / x.skilled));

/** The plain lines of the effect, each "now" and "if filled". */
export function effectLines(say: Say, p: ReturnType<typeof project>):
  string[] {
  const nc = say("pjNotCounted");
  const v = (x: number | string | null): string =>
    x === null ? nc : String(x);
  const { before: a, after: z } = p;
  const out = [say("pjHeadcount", { a: a.headcount, b: z.headcount }),
    say("pjBand", { a: say(BAND[a.band]), b: say(BAND[z.band]) }),
    say("pjHave", { a: v(a.have), b: v(z.have) }),
    say("pjShare", { a: v(shareOf(a)), b: v(shareOf(z)) })];
  if (z.view !== null) {
    out.push(say("pjRequired", { a: v(a.view?.required ?? null),
      b: v(z.view.required) }), say("pjGap", { a: v(a.view?.gap ?? null),
      b: v(z.view.gap) }));
  }
  if (z.mid !== null && a.mid !== null) {
    out.push(say("pjMid", { a: a.mid.made, b: z.mid.made }),
      say("pjMidShort", { a: v(a.mid.short), b: v(z.mid.short) }));
  }
  if (z.band === "under20") out.push(say("pjUnder"));
  return out;
}

/**
 * One requisition's Emiratisation plan: mark the post as planned for
 * an Emirati with a reason, and read the effect on the company's own
 * count if it is filled, as we read it, with the rule's source and
 * status in the explain drawer. Never a statement about a fine.
 */
export function EmirCard(p: { r: ReqView; heading?: boolean }) {
  const o = useHc();
  const { say, data, state, hc } = o;
  const em = useEmWords();
  const plan = hc.plans[p.r.key];
  const planned = plan?.planned === true;
  const [reason, setReason] = useState("");
  const [need, setNeed] = useState(false);
  const [show, setShow] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const proj = project(data, state, p.r);
  const lines = effectLines(say, proj);
  const open = planned || show;
  return (
    <div data-emirati-plan={p.r.key}>
      <Card as="section" ariaLabel={p.r.title} container>
        <SectionHeader level={2} title={<>
          {p.heading === true
            ? <a href={reqHref(p.r.key)}>{p.r.title}</a>
            : say("emCardTitle")}{" "}
          <span data-plan={planned ? "yes" : "no"}>
            <StatusChip tone={planned ? "positive" : "neutral"}>
              {planned ? say("emPlanned") : say("emNotPlanned")}
            </StatusChip>
          </span></>} />
        <div className={s.form}>
          {plan !== undefined && (
            <p className={`${s.quiet} ${s.wide}`}>
              {plan.reason !== "" && `${plan.reason}. `}
              {say("emBy", { name: o.who(plan.by),
                date: o.day(plan.on) })}</p>)}
          <label className={`${s.field} ${s.wide}`}>
            <span>{say("emReason")}</span>
            <input value={reason} maxLength={200} disabled={!o.may}
              onChange={(e) => setReason(e.target.value)} />
            {need && <small role="alert">{say("emNeedReason")}</small>}
          </label>
          <div className={`${s.actions} ${s.wide}`}>
            {planned ? (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={!o.may} onClick={() => {
                  o.run({ op: "emir-plan", reqKey: p.r.key, planned: false,
                    reason }, "emUnmarked");
                  setReason("");
                }}>{say("emUnmark")}</button>
            ) : (
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={!o.may} onClick={() => {
                  if (reason.trim() === "") {
                    setNeed(true);
                    return;
                  }
                  setNeed(false);
                  o.run({ op: "emir-plan", reqKey: p.r.key, planned: true,
                    reason }, "emMarked");
                  setReason("");
                }}>{say("emMark")}</button>)}
            {!planned && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                aria-expanded={show} onClick={() => setShow(!show)}>
                {show ? say("emHide") : say("emShow")}</button>)}
            <a className={`${b.btn} ${b.quiet}`}
              href={hrefOf("hirecost", "emirati")}>{say("navEmirati")}</a>
          </div>
          {open && (
            <div className={`${s.form} ${s.wide}`} data-effect="">
              <ul className={`${s.list} ${s.wide}`}>
                {lines.map((l) => <li key={l}>{l}</li>)}
              </ul>
              <p className={`${s.line} ${s.wide}`}
                data-target={proj.whyNot === null ? "yes" : "not-computed"}>
                {proj.whyNot === null
                  ? say("emTargetYes", { day: o.day(proj.day) })
                  : say("emTargetNo", { why: say(WHY[proj.whyNot]) })}{" "}
                <RuleFlag keys={proj.keys} say={em} />{" "}
                <ExplainButton label={say("emCardTitle")}
                  onOpen={() => setDrawer(true)} />
              </p>
              {proj.noPay && proj.whyNot !== "no-pay" && (
                <p className={`${s.line} ${s.wide}`} data-no-pay="">
                  {say("emTargetNo", { why: say("whyNoPay") })}</p>)}
              <p className={`${s.quiet} ${s.wide}`}>
                {say("pjAssume")} {say("pjNote")}</p>
            </div>)}
        </div>
        <Explain open={drawer} onClose={() => setDrawer(false)}
          title={say("exEmTitle")} lines={[...lines, say("pjAssume"),
            say("pjNote")]}>
          <p className={s.line}>{say("exEmRules")}</p>
          <RulesTable keys={proj.keys} say={em} />
        </Explain>
      </Card>
    </div>
  );
}
