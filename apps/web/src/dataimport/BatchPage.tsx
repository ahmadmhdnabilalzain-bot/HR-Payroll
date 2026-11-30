import { useState } from "react";
import { ExplainLink } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { countExplain } from "./explain";
import { daysPlain, maskIban, toFils } from "./norm";
import type { ImportBatch } from "./overlay";
import { MIN_REASON } from "./state";
import { useActor, useSay } from "./shared";
import { say as sayIn, type WordKey } from "./strings";
import type { RowStatus } from "./diff";
import s from "./dataimport.module.css";

const HIST: Record<ImportBatch["history"][number]["what"], WordKey> = {
  committed: "hCommitted", "rollback-requested": "hRequested",
  "rollback-signed": "hSigned", "rollback-cancelled": "hCancelled",
  "rolled-back": "hRolled" };

function Rows(p: { x: ImportBatch }) {
  const say = useSay();
  const { lang } = useLocale();
  const x = p.x;
  return (
    <div className={s.scroll}>
      <table className={s.table} data-testid="di-batch-rows">
        <thead><tr><th>{say("colId")}</th><th>{say("colResult")}</th>
          {x.kind === "people"
            ? <><th>{say("colName")}</th><th>{say("f.department")}</th>
              <th>{say("f.iban")}</th></>
            : <><th className={s.end}>{say("colGross")}</th>
              <th className={s.end}>{say("colDeductions")}</th>
              <th className={s.end}>{say("colLeave")}</th>
              <th className={s.end}>{say("colGratuity")}</th></>}
        </tr></thead>
        <tbody>
          {x.kind === "people" ? x.people.map((r) => (
            <tr key={r.key}><td>{r.id}</td><td>{say(r.status)}</td>
              <td>{(lang === "ar" ? r.values.nameAr : r.values.nameEn) ??
                r.values.nameEn ?? r.values.nameAr ?? ""}</td>
              <td>{r.values.department ?? ""}</td>
              <td>{r.values.iban === undefined ? ""
                : maskIban(r.values.iban)}</td></tr>))
            : x.balances.map((r) => (
              <tr key={r.key}><td>{r.id}</td><td>{say(r.status)}</td>
                <td className={s.end}><Money
                  value={toFils(r.values.ytdGross)} tween={false} /></td>
                <td className={s.end}><Money
                  value={toFils(r.values.ytdDeductions)}
                  tween={false} /></td>
                <td className={s.end}>{daysPlain(r.values.leaveDays)}</td>
                <td className={s.end}><Money
                  value={toFils(r.values.gratuity)} tween={false} /></td>
              </tr>))}
        </tbody>
      </table>
    </div>
  );
}

/** `#/dimport/batch/<no>`: one batch, its rows, history and roll back. */
export function BatchPage(p: { no: number }) {
  const say = useSay();
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const me = useActor();
  const toast = useToast();
  const [reason, setReason] = useState("");
  const x = state.diBatches.find((y) => y.no === p.no);
  const back = { label: say("back"), href: hrefOf("dimport") };
  if (x === undefined) {
    return (
      <div className={s.frame}>
        <PageHead title={say("batchTitle", { no: p.no })} back={back} />
        <p className={s.note} data-testid="di-batch-none">
          {say("notFound")}</p>
      </div>
    );
  }
  const name = (id: string): string => data.people.person(id)?.name[lang] ??
    id;
  const needsGm = state.diSettings.rollbackNeedsGm;
  const may = !me.readOnly;
  const rows: { row: number; status: RowStatus; id: string }[] =
    (x.kind === "people" ? x.people : x.balances).map((r, i) => ({
      row: i + 1, status: r.status, id: r.id }));
  const stWord = x.status === "live" ? "stLive"
    : x.status === "pending" ? "stPending" : "stRolled";
  const rb = x.rollback;
  const ask = (): void => {
    dispatch({ type: "di-rollback", no: x.no, reason, by: me.by,
      role: state.role, on: me.today });
    toast.show(say(needsGm ? "rolledAsked" : "rolledDone", { no: x.no }));
    setReason("");
  };
  return (
    <div className={s.frame}>
      <PageHead title={say("batchTitle", { no: x.no })} back={back}
        lede={say(x.kind === "people" ? "peopleFile" : "balancesFile")} />
      <dl className={s.facts}>
        <dt>{say("status")}</dt>
        <dd data-testid="di-batch-status">{say(stWord)}</dd>
        <dt>{say("by")}</dt><dd>{name(x.by)}</dd>
        <dt>{say("on")}</dt><dd>{formatDate(x.on, lang)}</dd>
        <dt>{say("fileName")}</dt><dd>{x.fileName}</dd>
        <dt>{say("hashName")}</dt><dd>{x.nameHash}</dd>
        <dt>{say("hashContent")}</dt><dd>{x.contentHash}</dd>
        {x.asOf !== null && <><dt>{say("asAt")}</dt>
          <dd>{formatDate(x.asOf, lang)}</dd></>}
        {(["new", "changed", "unchanged", "rejected"] as const).map((k) => (
          <div key={k} style={{ display: "contents" }}>
            <dt>{say(k)}</dt>
            <dd>{x.counts[k]}{" "}
              <ExplainLink explanation={countExplain(lang, x.kind, k,
                x.counts, rows, x.fileName)}>{say("why")}
              <span className="visually-hidden"> {say(k)}</span>
              </ExplainLink></dd>
          </div>))}
      </dl>
      {x.status === "live" && me.role === "hr" && (
        <section className={s.block} aria-labelledby="di-rb">
          <h2 className={s.h2} id="di-rb">{say("rollbackHead")}</h2>
          <p className={s.muted}>{say("rollbackLede")}</p>
          <p className={s.note}>{say(needsGm ? "rollbackGm"
            : "rollbackHr")}</p>
          <div className={s.field}>
            <label className={s.label} htmlFor="di-reason">
              {say("reason")}</label>
            <textarea id="di-reason" className={s.area} dir="auto"
              value={reason} onChange={(e) => setReason(e.target.value)} />
            {reason.trim().length < MIN_REASON && <span className={s.muted}>
              {say("reasonShort")}</span>}
          </div>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.danger}`}
              data-testid="di-rollback" onClick={ask}
              disabled={!may || reason.trim().length < MIN_REASON}>
              {say(needsGm ? "rollbackAsk" : "rollbackDo")}</button>
          </div>
        </section>)}
      {x.status === "pending" && (
        <section className={s.block}>
          <p className={s.note}>{say("stPending")}</p>
          <div className={s.row}>
            {me.role === "gm" && (
              <button type="button" className={`${b.btn} ${b.primary}`}
                data-testid="di-sign" disabled={!may}
                onClick={() => dispatch({ type: "di-rollback-sign",
                  no: x.no, by: me.by, role: state.role, on: me.today })}>
                {say("sign")}</button>)}
            <button type="button" className={`${b.btn} ${b.secondary}`}
              data-testid="di-withdraw" disabled={!may}
              onClick={() => dispatch({ type: "di-rollback-cancel",
                no: x.no, by: me.by, role: state.role, on: me.today })}>
              {say("withdraw")}</button>
          </div>
        </section>)}
      {rb !== null && (
        <p className={s.note} data-testid="di-reason-given">
          {sayIn(lang, "reasonGiven")}: {rb.reason}</p>)}
      <section className={s.block}>
        <h2 className={s.h2}>{say("history")}</h2>
        <ol className={s.history}>
          {x.history.map((h, i) => (
            <li key={i}>{sayIn(lang, HIST[h.what])}, {name(h.by)},{" "}
              {formatDate(h.on, lang)}</li>))}
        </ol>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{say("rowsHead")}</h2>
        <Rows x={x} />
      </section>
      <PageFoot />
    </div>
  );
}
