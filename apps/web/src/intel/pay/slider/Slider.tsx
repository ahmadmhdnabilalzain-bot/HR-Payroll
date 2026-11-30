import {
  BENEFIT_CATALOGUE,
  LOCKED_ITEMS,
  SLIDER_NOTES,
  sliderResult,
  type SliderResult,
  type TakeFrom,
} from "../data";
import { useState } from "react";
import type { DemoEmployee } from "../data";
import type { PdfDoc } from "../../../pdf/types";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { useMaskText } from "../../../ui/mask";
import { Money } from "../../../ui/Money";
import { PageHead } from "../../../ui/templates";
import { canAct, canSign } from "../access";
import { Basis, Btn, Chip, Guard, Section, useDay } from "../parts";
import { ofKind, useIp } from "../store";
import s from "../ip.module.css";

/**
 * `#/intel-pay/slider`: at renewal or review, trade cash for leave days,
 * an allowance in kind, a higher family medical tier or an education
 * stipend with the total cost to the company held constant. The
 * consequences come first (basic salary, gratuity from the engine, the
 * contract wording, the rule pack's base rules). The result is a
 * PROPOSAL: it needs the employee's agreement and sign-off, and the pay
 * run never reads it.
 */
export function Slider() {
  return <Guard page="slider"><Body /></Guard>;
}

const Pair = (p: { a: SliderResult["basicBefore"] | null;
  b: SliderResult["basicBefore"] | null; none: string }) => p.a === null
  ? <span className={s.muted}>{p.none}</span> : (
    <span><Money value={p.a} size="sm" /> to <Money value={p.b ?? p.a}
      size="sm" /></span>);

function Body() {
  const ip = useIp();
  const { c, viewer, log } = ip;
  const own = viewer.role === "employee";
  const staff = c.employees.filter((e) => e.leavingDate === null);
  const [who, setWho] = useState(own ? viewer.me : "emp-016");
  const e = staff.find((x) => x.id === who) ?? staff[0]!;
  const [q, setQ] = useState<Record<string, number>>({});
  const [from, setFrom] = useState<TakeFrom>("allowances");
  const [read, setRead] = useState(false);
  const mask = useMaskText();
  const r = sliderResult(e, q, from, ip.today);
  const any = Object.values(q).some((n) => n > 0);
  const acts = canAct(viewer) && (viewer.role === "hr" || own);
  const mine = ofKind(log, "slider").filter((p) => !own ||
    p.personId === viewer.me);
  return (
    <section className={s.page} aria-labelledby="ip-sl">
      <PageHead id="ip-sl" title="Compensation slider"
        state={!any ? { word: "Nothing traded" }
          : !r.feasible ? { word: "Over the limit", tone: "warning" }
            : { word: "Draft" }}
        lede="Trade cash for something else with the total cost to the
          company held the same. The consequences are shown before anything
          can be proposed." />
      {own ? null : (
        <div className={s.field}>
          <label htmlFor="ip-sl-who">Person</label>
          <select id="ip-sl-who" className={s.select} value={e.id}
            onChange={(x) => { setWho(x.target.value); setQ({});
              setRead(false); }}>
            {staff.map((x) => <option key={x.id} value={x.id}>
              {x.fullName}</option>)}
          </select>
        </div>)}
      <Now e={e} r={r} />
      <Section id="ip-sl-sl" title="Trade">
        <div className={s.two}>
          {BENEFIT_CATALOGUE.map((b) => (
            <div key={b.id} className={s.slider}>
              <label htmlFor={`sl-${b.id}`}>{b.label}: <strong>{String(
                q[b.id] ?? 0)}</strong> {mask(b.unit)}</label>
              <input id={`sl-${b.id}`} type="range" min={0} max={b.max}
                step={1} value={q[b.id] ?? 0} onChange={(x) => {
                  setRead(false);
                  setQ({ ...q, [b.id]: Number(x.target.value) });
                }} />
              <span className={s.muted}>{b.source}{b.vatTreatment === null
                ? ". VAT treatment: not modelled." : ""}</span>
            </div>))}
        </div>
        <fieldset className={s.field}>
          <legend className={s.fieldLabel}>Take the cash from</legend>
          <label className={s.row}><input type="radio" name="from"
            checked={from === "allowances"} onChange={() => setFrom(
              "allowances")} /> Cash allowances first, then basic</label>
          <label className={s.row}><input type="radio" name="from"
            checked={from === "basic"} onChange={() => setFrom("basic")} />
            {" "}Basic first, then allowances</label>
        </fieldset>
        <details>
          <summary>Locked: not offered</summary>
          <ul className={s.list}>
            {LOCKED_ITEMS.map((l) => (
              <li key={l.label} className={s.item}><span>{l.label}</span>
                <span className={s.muted}>{l.why}</span></li>))}
          </ul>
        </details>
      </Section>
      <Consequences r={r} e={e} any={any} />
      {!any || !r.feasible ? null : (
        <section className={s.card} aria-labelledby="ip-sl-save">
          <h2 className={s.cardTitle} id="ip-sl-save">Make it a proposal
          </h2>
          <label className={s.row}>
            <input type="checkbox" checked={read}
              onChange={(x) => setRead(x.target.checked)} />
            I have read the consequences above
          </label>
          <div className={s.actions}>
            <Btn kind="primary" label="Save as a proposal" disabled={!read
              || !acts} onClick={() => {
              ip.step({ kind: "slider", personId: e.id, choices: q,
                takeFrom: from }, "Proposal saved. Nothing has changed yet");
              setQ({}); setRead(false);
            }} />
          </div>
        </section>)}
      <Proposals list={mine} />
      <Basis>{SLIDER_NOTES.join(" ")}</Basis>
    </section>
  );
}

function Now(p: { e: DemoEmployee; r: SliderResult }) {
  return (
    <ul className={s.strip}>
      <li className={s.stat}><span className={s.statValue}><Money
        value={p.r.basicBefore} size="lg" /></span><span
        className={s.statLabel}>Basic salary a month</span></li>
      <li className={s.stat}><span className={s.statValue}><Money
        value={p.r.allowancesBefore} size="lg" /></span><span
        className={s.statLabel}>Cash allowances a month</span></li>
      <li className={s.stat}><span className={s.statValue}><Money
        value={p.r.ctcBefore} size="lg" /></span><span
        className={s.statLabel}>Cost to the company, cash</span></li>
    </ul>
  );
}

function Consequences(p: { r: SliderResult; e: DemoEmployee; any: boolean }) {
  const { r } = p;
  const mask = useMaskText();
  return (
    <Section id="ip-sl-cons" title="What changes (read this first)"
      lede="Worked out by the engine from the numbers you set above.">
      {!p.any ? <p className={s.muted}>Move a slider to see the
        consequences.</p> : !r.feasible ? <p className={s.note}>{r.reason}</p>
        : (
          <>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <caption className="visually-hidden">Consequences
                </caption>
                <thead><tr><th scope="col">What</th>
                  <th scope="col">Before and after</th>
                  <th scope="col">Why it moves</th></tr></thead>
                <tbody>
                  <tr><td>Basic salary a month</td><td><Pair
                    a={r.basicBefore} b={r.basicAfter} none="" /></td>
                  <td>Cash is taken from the part you chose.</td></tr>
                  <tr><td>Cash allowances a month</td><td><Pair
                    a={r.allowancesBefore} b={r.allowancesAfter} none="" />
                  </td><td /></tr>
                  <tr><td>Cost to the company a month</td><td><Pair
                    a={r.ctcBefore} b={r.ctcAfter} none="" /></td>
                  <td>Held the same: what you give up equals what the
                    company spends on the benefits (<Money value={r.benefits}
                      size="sm" />).</td></tr>
                  <tr><td>Gratuity if leaving today</td><td><Pair
                    a={r.gratuityNow.before} b={r.gratuityNow.after}
                    none="Not applicable" /></td>
                  <td>{r.gratuityNow.note} Basic wage only (Art 51).</td></tr>
                  <tr><td>Gratuity after five more years</td><td><Pair
                    a={r.gratuityFive.before} b={r.gratuityFive.after}
                    none="Not applicable" /></td>
                  <td>The engine at that date with the basic shown; no pay
                    rise assumed.</td></tr>
                  <tr><td>One day of unused leave</td><td><Pair
                    a={r.leaveDayBefore} b={r.leaveDayAfter} none="" /></td>
                  <td>Paid on the basic wage.</td></tr>
                </tbody>
              </table>
            </div>
            <h3 className={s.cardTitle}>The rule pack's base rules</h3>
            <ul className={s.list}>
              {r.rules.map((x) => (
                <li key={x.key} className={s.item}>
                  <span>{x.moves}</span>
                  <span className={s.row}><Chip>{x.key}: {x.value}</Chip>
                    <Chip>{x.status}</Chip></span></li>))}
            </ul>
            <h3 className={s.cardTitle}>Contract wording that would change
            </h3>
            <ul className={s.list}>
              {r.contract.map((t) => <li key={t} className={s.item}>{mask(t)}
              </li>)}
            </ul>
          </>)}
    </Section>
  );
}

function Proposals(p: { list: ReturnType<typeof ofKind<"slider">> }) {
  const ip = useIp();
  const day = useDay();
  const mask = useMaskText();
  const { c, log, viewer } = ip;
  const agrees = ofKind(log, "slider-agree");
  const signs = ofKind(log, "slider-sign");
  return (
    <Section id="ip-sl-prop" title="Proposals"
      lede="A proposal changes nothing until the employee has agreed and the
        General manager has signed it off.">
      {p.list.length === 0 ? <p className={s.muted}>No proposal yet.</p> : (
        <ul className={s.cards}>
          {p.list.map((x) => {
            const e = c.employees.find((y) => y.id === x.personId)!;
            const r = sliderResult(e, x.choices, x.takeFrom, ip.today);
            const ag = agrees.find((a) => a.sliderSeq === x.seq);
            const sg = signs.find((a) => a.sliderSeq === x.seq);
            const status = sg !== undefined ? (sg.verdict === "signed"
              ? "Signed off" : "Declined") : ag !== undefined
              ? "Agreed by the employee; waiting for sign-off"
              : "Waiting for the employee's agreement";
            return (
              <li key={x.seq} className={s.card}>
                <div className={s.cardHead}>
                  <h3 className={s.cardTitle}>{e.fullName}</h3>
                  <Chip>{status}</Chip>
                </div>
                <ul className={s.list}>
                  {r.contract.slice(0, -1).map((t) => <li key={t}
                    className={s.item}>{mask(t)}</li>)}
                </ul>
                {ag === undefined ? null : <p className={s.muted}>Agreed on {
                  day(ag.agreedOn)}.</p>}
                <div className={s.actions}>
                  {ag === undefined && (viewer.role === "hr" ||
                    viewer.me === x.personId) && canAct(viewer) ? (
                      <Btn kind="primary" label={viewer.me === x.personId
                        ? "I agree" : "Record the employee's agreement"}
                      onClick={() => ip.step({ kind: "slider-agree",
                        sliderSeq: x.seq, agreedOn: ip.today },
                      "Agreement recorded")} />) : null}
                  {sg === undefined && canSign(viewer) ? (<>
                    <Btn kind="primary" label="Sign off" disabled={
                      ag === undefined} title={ag === undefined
                      ? "Needs the employee's agreement first" : ""}
                    onClick={() => ip.step({ kind: "slider-sign",
                      sliderSeq: x.seq, verdict: "signed" }, "Signed off")}
                    />
                    <Btn label="Decline" onClick={() => ip.step({
                      kind: "slider-sign", sliderSeq: x.seq,
                      verdict: "declined" }, "Declined")} /></>) : null}
                  {sg !== undefined && canSign(viewer) ? (
                    <Btn label="Take back the decision" onClick={() =>
                      ip.undo(sg.seq)} />) : null}
                  {sg === undefined && ag !== undefined && canAct(viewer) &&
                    (viewer.role === "hr" || viewer.me === x.personId) ? (
                      <Btn label="Withdraw agreement" onClick={() =>
                        ip.undo(ag.seq)} />) : null}
                  {sg === undefined && ag === undefined && canAct(viewer) &&
                    (viewer.role === "hr" || viewer.me === x.personId) ? (
                      <Btn label="Withdraw the proposal" onClick={() =>
                        ip.undo(x.seq)} />) : null}
                  <DownloadDoc menu={false} filename={`proposal-${e.id}`}
                    doc={() => proposalDoc(e.fullName, r, status)} />
                </div>
              </li>);
          })}
        </ul>)}
    </Section>
  );
}

function proposalDoc(name: string, r: SliderResult, status: string)
  : PdfDoc {
  return { kind: "report", title: "Compensation proposal",
    subtitle: `${name}: ${status}`,
    sections: [{ heading: "What changes", kvs: [
      ["Basic salary before", { fils: r.basicBefore }],
      ["Basic salary after", { fils: r.basicAfter }],
      ["Cost to the company before", { fils: r.ctcBefore }],
      ["Cost to the company after", { fils: r.ctcAfter }]] },
    { heading: "Contract wording", paragraphs: r.contract },
    { heading: "Basis", paragraphs: [...SLIDER_NOTES] }] };
}
