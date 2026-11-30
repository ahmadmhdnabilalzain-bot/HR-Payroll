import { useState } from "react";
import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { parseAmountInput } from "../i18n/amount-input";
import { Outside } from "../shell/Outside";
import h from "../people/hiring/hiring.module.css";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { reqCosts, costOfHire } from "./calc";
import { Explain, ExplainButton, Guard, Tag } from "./Bits";
import { KIND, totalLines } from "./CostPage";
import {
  COST_KINDS,
  interviewFils,
  isCostKind,
  whyNotCost,
  type CostRec,
  type CostWhy,
} from "./model";
import { useHc, type HcApi } from "./use";
import type { Key } from "./words";
import s from "./hirecost.module.css";

const WHY: Record<CostWhy, Key> = { "bad-kind": "whyKind",
  "need-req": "whyKind", "bad-amount": "whyAmount",
  "bad-minutes": "whyMinutes", "need-rate": "whyRate",
  "bad-date": "whyDate" };

function AddCost(p: { reqKey: string; hires: { id: string; name: string }[] }) {
  const o = useHc();
  const { say, hc, data } = o;
  const [kind, setKind] = useState("");
  const [amount, setAmount] = useState("");
  const [minutes, setMinutes] = useState("");
  const [date, setDate] = useState(data.hiring.asOf);
  const [hire, setHire] = useState("");
  const [note, setNote] = useState("");
  const [why, setWhy] = useState<Key | null>(null);
  const interview = kind === "interview";
  const preview = interview && hc.hourlyFils !== null &&
    /^\d+$/.test(minutes) ? interviewFils(Number(minutes), hc.hourlyFils)
    : null;
  const add = (): void => {
    let f = 0;
    if (!interview) {
      try {
        f = Number(parseAmountInput(amount));
      } catch {
        setWhy("whyAmount");
        return;
      }
    }
    const m = /^\d+$/.test(minutes) ? Number(minutes) : 0;
    const bad = whyNotCost({ reqKey: p.reqKey, kind, fils: f, minutes: m,
      on: date }, hc.hourlyFils);
    if (bad !== null || !isCostKind(kind)) {
      setWhy(bad === null ? "whyKind" : WHY[bad]);
      return;
    }
    setWhy(null);
    o.run({ op: "cost-add", reqKey: p.reqKey, hire, kind, fils: f,
      minutes: m, note, cdate: date }, "added");
    setAmount("");
    setMinutes("");
    setNote("");
  };
  return (
    <section className={h.group} aria-labelledby="hc-add">
      <h2 id="hc-add" className={h.section}>{say("addTitle")}</h2>
      <label className={h.field}>
        <span>{say("fKind")}</span>
        <select value={kind} disabled={!o.may}
          onChange={(e) => setKind(e.target.value)}>
          <option value="">-</option>
          {COST_KINDS.map((k) => (
            <option key={k} value={k}>{say(KIND[k])}</option>))}
        </select>
        {kind === "visa" && <small>{say("visaHelp")}</small>}
      </label>
      {interview ? (
        <label className={h.field}>
          <span>{say("fMinutes")}</span>
          <input inputMode="numeric" value={minutes} disabled={!o.may}
            onChange={(e) => setMinutes(e.target.value.replace(/\D/g,
              ""))} />
          <small>{hc.hourlyFils === null ? say("hourlyNone")
            : say("hourlyNow", { amount: o.money(hc.hourlyFils) })}
            {preview === null ? "" : ` = ${o.money(preview)}`}</small>
        </label>
      ) : (
        <label className={h.field}>
          <span>{say("fAmount")}</span>
          <input inputMode="decimal" value={amount} disabled={!o.may}
            onChange={(e) => setAmount(e.target.value)} />
        </label>)}
      <label className={h.field}>
        <span>{say("fDate")}</span>
        <input type="date" value={date} disabled={!o.may}
          onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className={h.field}>
        <span>{say("fHire")}</span>
        <select value={hire} disabled={!o.may}
          onChange={(e) => setHire(e.target.value)}>
          <option value="">{say("fHireReq")}</option>
          {p.hires.map((x) => (
            <option key={x.id} value={x.id}>{x.name}</option>))}
        </select>
      </label>
      <label className={`${h.field} ${h.wide}`}>
        <span>{say("fNote")}</span>
        <input value={note} maxLength={200} disabled={!o.may}
          onChange={(e) => setNote(e.target.value)} />
      </label>
      {why !== null && <p className={`${h.wide} ${s.line}`} role="alert">
        {say(why)}</p>}
      <div className={h.wide}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={!o.may} onClick={add}>{say("addGo")}</button>
      </div>
    </section>
  );
}

function RecordRow(p: { r: CostRec; o: HcApi; hireName: string }) {
  const { r, o } = p;
  const { say } = o;
  const [voiding, setVoiding] = useState(false);
  const [reason, setReason] = useState("");
  const [need, setNeed] = useState(false);
  return (
    <li className={h.row} data-record={r.id}
      data-voided={r.voided === null ? "no" : "yes"}>
      <span className={h.rowHead}>
        {say(KIND[r.kind])}
        {r.kind === "interview" && <>{", "}{say("recInterview", {
          minutes: r.minutes, rate: o.money(r.rateFils) })}</>}
        {r.hire !== "" && <>{", "}{say("recHire", { name: p.hireName })}
        </>}
        {r.by === "sample" && <>{" "}<Tag>{say("sampleTag")}</Tag></>}
      </span>
      <span>{o.day(r.on)}{r.note !== "" && `, ${r.note}`}</span>
      <span className={h.rowEnd}>
        <Money value={fils(BigInt(r.fils))} size="sm" />
        {r.voided !== null ? <span>{say("recVoided",
          { reason: r.voided.reason })}</span> : (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={!o.may} aria-expanded={voiding}
            onClick={() => setVoiding(!voiding)}>{say("voidBtn")}
          </button>)}
      </span>
      {voiding && r.voided === null && (
        <span className={h.wide}>
          <label className={h.field}>
            <span>{say("voidWhy")}</span>
            <input value={reason} maxLength={200}
              onChange={(e) => setReason(e.target.value)} />
            {need && <small role="alert">{say("voidNeed")}</small>}
          </label>
          <span className={s.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                if (reason.trim() === "") {
                  setNeed(true);
                  return;
                }
                o.run({ op: "cost-void", id: r.id, reason }, "voided");
                setVoiding(false);
              }}>{say("voidGo")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setVoiding(false)}>{say("voidCancel")}
            </button>
          </span>
        </span>)}
    </li>
  );
}

/** `#/hirecost/req/<key>`: one requisition's costs, with adding. */
export function ReqCostPage(p: { reqKey: string }) {
  const o = useHc();
  const { say, data, state, hc } = o;
  const r = reqCosts(data, state, hc.records).find((x) =>
    x.req.key === p.reqKey);
  const [explain, setExplain] = useState(false);
  if (r === undefined) return <Outside missing />;
  const hires = r.hires.map((c) => ({ id: c.id, name: c.name }));
  const nameOf = (id: string): string =>
    hires.find((x) => x.id === id)?.name ?? id;
  return (
    <Guard>
      <div className={tp.page}>
        <PageHead title={say("reqTitle", { title: r.req.title })}
          lede={say("reqLede")}
          back={{ label: say("back"), href: hrefOf("hirecost") }} />
        <section className={h.group} aria-labelledby="hc-tot">
          <h2 id="hc-tot" className={h.section}>{say("byKindTitle")}</h2>
          <div className={`${h.wide} ${h.tableWrap}`}>
            <table className={h.table} data-kinds="">
              <caption className="visually-hidden">{say("byKindTitle")}
              </caption>
              <tbody>
                {COST_KINDS.map((k) => (
                  <tr key={k}>
                    <th scope="row">{say(KIND[k])}</th>
                    <td className={s.num}>
                      <Money value={fils(BigInt(r.kinds[k]))}
                        size="sm" /></td>
                  </tr>))}
                <tr>
                  <th scope="row">{say("totalLabel")}</th>
                  <td className={s.num} data-total="">
                    <Money value={fils(BigInt(r.total))} size="sm" />
                    {" "}<ExplainButton label={say("totalLabel")}
                      onOpen={() => setExplain(true)} /></td>
                </tr>
                <tr>
                  <th scope="row">{say("hiresLabel")}</th>
                  <td className={s.num}>{r.hires.length}</td>
                </tr>
                <tr>
                  <th scope="row">{say("perHireLabel")}</th>
                  <td className={s.num}>{r.perHire === null
                    ? <span className={s.notComputed}>
                      {say("notComputed")}</span>
                    : <Money value={fils(BigInt(r.perHire))}
                      size="sm" />}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {r.perHire === null && <p className={h.quiet}>{say("noHire")}</p>}
          {r.hires.length > 0 && (
            <ul className={`${h.wide} ${h.list}`}>
              {r.hires.map((c) => (
                <li key={c.id}>{c.name}{": "}
                  <Money value={fils(BigInt(costOfHire(hc.records,
                    c.id)))} size="sm" /></li>))}
            </ul>)}
        </section>
        <AddCost reqKey={r.req.key} hires={hires} />
        <section className={h.group} aria-labelledby="hc-recs">
          <h2 id="hc-recs" className={h.section}>{say("recordsTitle")}</h2>
          {r.records.length === 0
            ? <p className={`${h.wide} ${h.quiet}`}>{say("noRecords")}</p>
            : (
              <ul className={`${h.wide} ${h.rows}`}
                aria-label={say("recordsTitle")}>
                {r.records.map((x) => (
                  <RecordRow key={x.id} r={x} o={o}
                    hireName={nameOf(x.hire)} />))}
              </ul>)}
        </section>
        <Explain open={explain} onClose={() => setExplain(false)}
          title={say("exTitle")} lines={totalLines(o, r)} />
      </div>
    </Guard>
  );
}
