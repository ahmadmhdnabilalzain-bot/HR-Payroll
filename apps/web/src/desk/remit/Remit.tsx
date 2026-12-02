import { fils } from "@payroll/engine";
import { useState } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import {
  Card, SectionHeader, StatTile,
} from "../../ui/kit";
import { ScrollText, Users } from "../../ui/kit/icons";
import { Money } from "../../ui/Money";
import { Empty } from "../../ui/templates";
import { useDeskLite } from "../ctx";
import { PortNote } from "../PortNote";
import { Basis, Page, Pill, useDo } from "../ui";
import s from "../desk.module.css";
import { demoPartner } from "./demo-adapter";
import { Explain, type Pick } from "./Explain";
import { Foreign } from "./Foreign";
import { check, counts, IDEA, MAX_LABEL, netOf, priced, rateText,
  seesCounts, type Draft, type Priced } from "./model";
import r from "./remit.module.css";
import { useWords } from "./words";

/**
 * `#/desk/remit`: a person records, for themselves, how they would
 * split money AFTER their salary has been paid in full by the normal
 * payroll file: a percentage or a fixed amount, to a label and a
 * currency, with the demo partner's sample rate shown as a sample.
 * Nothing here changes how salary is paid or the salary file, and
 * nothing moves money. The instruction is the person's own to give to
 * their own partner; other seats see only counts. Counsel must check
 * the labour-law and WPS position before any live partner is
 * connected.
 */
export function Remit(_p: { rest: string[] }) {
  const c = useDeskLite();
  const { state } = useDemo();
  const say = useWords();
  const { lang } = useLocale();
  const act = useDo();
  const port = demoPartner(c.asOf);
  const rows = priced(c, state, port);
  const net = netOf(c);
  const [pick, setPick] = useState<Pick | null>(null);
  const [draft, setDraft] = useState<Draft>({ label: "",
    currency: port.currencies()[0]?.code ?? "", mode: "percent",
    text: "" });
  const [err, setErr] = useState("");
  const set = (d: Partial<Draft>): void => setDraft({ ...draft, ...d });
  const save = (): void => {
    const v = check(c, state, port, draft);
    if (!v.ok) {
      setErr(v.error === "label" ? "errLabel" : v.error === "currency"
        ? "errCurrency" : v.error === "value" ? "errValue"
          : v.error === "over" ? "errOver" : "errMany");
      return;
    }
    setErr("");
    act.log({ idea: IDEA, kind: "split-add",
      ref: `rs-${String(state.desk.next)}`, note: draft.label.trim(),
      data: { mode: draft.mode, value: v.value, cur: draft.currency } },
    say("saved"));
    setDraft({ ...draft, label: "", text: "" });
  };
  const why = (what: string, k: Pick) => (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      aria-label={say("whyFor", { what })} onClick={() => setPick(k)}>
      {say("why")}</button>);
  const n = counts(state);
  return (
    <Page id="remit" title={say("title")} lede={say("lede")}
      state={rows.length === 0 ? { word: say("stateNone") }
        : { word: say("stateN", { n: rows.length }) }}>
      <Card variant="tinted" tone="attention" informational>
        <div role="note">
          <p>{say("scope")}</p>
          <p>{say("counsel")}</p>
          <p>{say("privacy")}</p>
        </div>
      </Card>
      <PortNote adapter={port.info} />
      <p className={r.sample}>{say("sample")}</p>
      <Card as="section" labelledBy="remit-new" pad="md">
        <SectionHeader level={2} id="remit-new"
          title={say("formTitle")} />
        <div className={s.form}>
          <label className={s.field}>{say("label")}
            <input className={s.input} value={draft.label}
              maxLength={MAX_LABEL}
              onChange={(e) => set({ label: e.target.value })} />
            <span className={r.sample}>{say("labelHint")}</span></label>
          <div className={s.row}>
            <label className={s.field}>{say("currency")}
              <select className={s.input} value={draft.currency}
                onChange={(e) => set({ currency: e.target.value })}>
                {port.currencies().map((x) => (
                  <option key={x.code} value={x.code}>
                    {x.code}, {x.name[lang]}</option>))}
              </select></label>
            <label className={s.field}>{say("mode")}
              <select className={s.input} value={draft.mode}
                onChange={(e) => set({ mode: e.target.value === "fixed"
                  ? "fixed" : "percent" })}>
                <option value="percent">{say("modePercent")}</option>
                <option value="fixed">{say("modeFixed")}</option>
              </select></label>
            <label className={s.field}>{say(draft.mode === "percent"
              ? "valuePercent" : "valueFixed")}
              <input className={s.input} inputMode="decimal"
                value={draft.text}
                onChange={(e) => set({ text: e.target.value })} /></label>
          </div>
          {err !== "" && <p className={s.warn} role="alert">{say(err)}</p>}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={save}>{say("save")}</button>
          </div>
        </div>
      </Card>
      <Card as="section" labelledBy="remit-mine" pad="md"
        informational={rows.length === 0}>
        <SectionHeader level={2} id="remit-mine"
          title={say("listTitle")} />
        {net === null && rows.some((x) => x.split.mode === "percent") && (
          <p className={s.meta}>{say("noNet")}</p>)}
        {rows.length === 0 ? (
          <Empty compact title={say("emptyTitle")}
            why={say("emptyWhy")} />
        ) : (
          <ul className={r.list} aria-label={say("listTitle")}>
            {rows.map((x) => (
              <Instruction key={x.split.ref} x={x} why={why}
                onEnd={() => act.log({ idea: IDEA, kind: "split-end",
                  ref: x.split.ref }, say("ended"))}
                ref0={port.instruct({ currency: x.split.currency,
                  amount: x.amount ?? fils(0n),
                  ref: x.split.ref })
                  .reference} />))}
          </ul>)}
      </Card>
      {seesCounts(c.viewer) && (
        <Card as="section" labelledBy="remit-counts" pad="md" informational>
          <SectionHeader level={2} id="remit-counts"
            title={say("countsTitle")} />
          <div className={r.stats}>
            <StatTile flat icon={Users} label={say("countPeople")}
              value={n.people} />
            <StatTile flat icon={ScrollText} label={say("countInst")}
              value={n.instructions} />
          </div>
          <p className={s.meta}>{say("countsNote")}</p>
        </Card>)}
      <Basis>{say("basis")}</Basis>
      <Explain rows={rows} net={net} pick={pick}
        onClose={() => setPick(null)} />
    </Page>
  );
}

function Instruction(p: { x: Priced; ref0: string;
  why(what: string, k: Pick): React.ReactNode; onEnd(): void }) {
  const { x } = p;
  const say = useWords();
  const sp = x.split;
  const how = sp.mode === "percent"
    ? say("how.percent", { pct: `${String((sp.bps ?? 0) / 100)}%` })
    : say("how.fixed");
  const row = (label: string, v: React.ReactNode, k: Pick | null) => (
    <tr><th scope="row">{label}</th><td>{v}</td>
      <td>{k === null ? null : p.why(label, k)}</td></tr>);
  return (
    <Card as="li" container>
      <SectionHeader level={3} title={say("cardTitle",
        { label: sp.label, cur: sp.currency })}
      action={<Pill>{how}</Pill>} />
      <div className={s.tableWrap}>
      <table className={`${s.table} ${r.rows}`} aria-label={sp.label}>
        <tbody>
          {row(say("amount"), x.amount === null ? "-"
            : <Money value={x.amount} size="sm" />,
          { ref: sp.ref, kind: "amount" })}
          {x.conv !== null && x.quote !== null && (
            <>
              {row(say("fee"), <Money value={x.conv.fee} size="sm" />,
                { ref: sp.ref, kind: "converted" })}
              {row(say("converted"), <Foreign code={sp.currency}
                minor={x.conv.out} />, { ref: sp.ref, kind: "converted" })}
            </>)}
        </tbody>
      </table>
      </div>
      {x.quote !== null && (
        <p className={s.meta}>{say("rate", { rate: rateText(
          x.quote.rateMicro), cur: sp.currency })}</p>)}
      <p className={s.meta}>{say("demoRef", { ref: p.ref0 })}</p>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={p.onEnd}>{say("end")}</button>
      </div>
    </Card>
  );
}
