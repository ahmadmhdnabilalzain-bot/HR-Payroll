import { useState } from "react";
import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { parseAmountInput } from "../i18n/amount-input";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { amountsHidden } from "../ui/mask";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { reqCosts } from "./calc";
import {
  Explain,
  ExplainButton,
  Guard,
  NotComputed,
  SubNav,
} from "./Bits";
import { useHc } from "./use";
import s from "./hirecost.module.css";

/** The company's own hourly cost of interview time. */
function Hourly() {
  const o = useHc();
  const { say, hc } = o;
  // Hide amounts and the IT seat: no typed rate is shown or taken.
  const hidden = amountsHidden(o.state);
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  const save = (): void => {
    try {
      const f = Number(parseAmountInput(text));
      if (f <= 0) throw new Error("zero");
      setBad(false);
      o.run({ op: "hourly", fils: f }, "hourlySaved");
      setText("");
    } catch {
      setBad(true);
    }
  };
  return (
    <Card as="section" labelledBy="hc-hourly" container>
      <SectionHeader id="hc-hourly" title={say("hourlyTitle")} />
      <div className={s.form}>
        <p className={`${s.quiet} ${s.wide}`}>{say("hourlyLede")}</p>
        <p className={`${s.line} ${s.wide}`} data-hourly="">
          {hc.hourlyFils === null ? say("hourlyNone")
            : say("hourlyNow", { amount: o.money(hc.hourlyFils) })}</p>
        <label className={`${s.field} ${s.wide}`}>
          <span>{say("hourlyLabel")}</span>
          <input inputMode="decimal" value={hidden ? "" : text}
            disabled={hidden || !o.may}
            onChange={(e) => setText(e.target.value)} />
          {hidden && <small>{say("hourlyHidden")}</small>}
          {bad && !hidden && <small role="alert">{say("hourlyBad")}</small>}
        </label>
        <div className={`${s.actions} ${s.wide}`}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={hidden || !o.may} onClick={save}>
            {say("hourlySave")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={!o.may || hc.hourlyFils === null}
            onClick={() => o.run({ op: "hourly", fils: null },
              "hourlyCleared")}>{say("hourlyClear")}</button>
        </div>
      </div>
    </Card>
  );
}

/** `#/hirecost`: every requisition with what finding people cost. */
export function CostPage() {
  const o = useHc();
  const { say, data, state, hc } = o;
  const rows = reqCosts(data, state, hc.records);
  const [open, setOpen] = useState<string | null>(null);
  const on = rows.find((r) => r.req.key === open);
  return (
    <Guard>
      <div className={tp.page}>
        <PageHead title={say("costTitle")} lede={say("costLede")} />
        <SubNav here="cost" />
        <Hourly />
        {rows.length === 0 ? <p className={s.quiet}>{say("noReqs")}</p> : (
          <Card pad="none" container>
            <div className={s.tableWrap}>
              <table className={s.table} data-cost-list="">
                <caption className="visually-hidden">{say("costTitle")}
                </caption>
                <thead><tr>
                  <th scope="col">{say("colReq")}</th>
                  <th scope="col">{say("colDept")}</th>
                  <th scope="col" className={s.num}>{say("colTotal")}</th>
                  <th scope="col" className={s.num}>{say("colHires")}</th>
                  <th scope="col" className={s.num}>{say("colPerHire")}</th>
                  <th scope="col"><span className="visually-hidden">
                    {say("open")}</span></th>
                </tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.req.key}>
                      <th scope="row">
                        <a href={hrefOf("hirecost", "req", r.req.key)}>
                          {r.req.title}</a></th>
                      <td>{r.req.departmentText}</td>
                      <td className={s.num}>
                        <Money value={fils(BigInt(r.total))} size="sm" />
                        {" "}<ExplainButton label={r.req.title}
                          onOpen={() => setOpen(r.req.key)} /></td>
                      <td className={s.num}>{r.hires.length}</td>
                      <td className={s.num}>{r.perHire === null
                        ? <NotComputed>{say("notComputed")}</NotComputed>
                        : <Money value={fils(BigInt(r.perHire))}
                          size="sm" />}</td>
                      <td><a className={`${b.btn} ${b.secondary}`}
                        href={hrefOf("hirecost", "req", r.req.key)}
                        aria-label={`${say("open")}: ${r.req.title}`}>
                        {say("open")}</a></td>
                    </tr>))}
                </tbody>
              </table>
            </div>
          </Card>)}
        <Explain open={on !== undefined} onClose={() => setOpen(null)}
          title={say("exTitle")} lines={on === undefined ? []
            : totalLines(o, on)} />
      </div>
    </Guard>
  );
}

export function totalLines(o: ReturnType<typeof useHc>,
  r: ReturnType<typeof reqCosts>[number]): string[] {
  const { say } = o;
  const live = r.records.filter((x) => x.voided === null);
  const out = [say("exTotal", { amount: o.money(r.total),
    n: live.length })];
  for (const [k, n] of Object.entries(r.kinds)) {
    const mine = live.filter((x) => x.kind === k);
    if (n > 0) out.push(say("exKind", { kind: say(KIND[k as KindId]),
      amount: o.money(n), n: mine.length }));
  }
  if (r.kinds.interview > 0) out.push(say("exInterview"));
  out.push(r.perHire === null ? say("exPerHireNone")
    : say("exPerHire", { total: o.money(r.total), n: r.hires.length }));
  return out;
}

type KindId = "agency" | "advert" | "interview" | "relocation" | "visa" |
  "other";
export const KIND: Record<KindId, "kindAgency" | "kindAdvert" |
  "kindInterview" | "kindRelocation" | "kindVisa" | "kindOther"> = {
  agency: "kindAgency", advert: "kindAdvert", interview: "kindInterview",
  relocation: "kindRelocation", visa: "kindVisa", other: "kindOther" };
