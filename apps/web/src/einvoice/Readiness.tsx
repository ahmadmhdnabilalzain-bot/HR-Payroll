import { fils, type Fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { parseAmountInput } from "../i18n/amount-input";
import { DownloadPdf } from "../pdf";
import b from "../ui/button.module.css";
import { LinkItem } from "../ui/RowLink";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { Frame } from "./Common";
import { checkExplanation, dateExplanation, valueText } from "./explain";
import { readinessPdf } from "./pdf";
import { bandFor, dateRows } from "./readiness";
import type { EinvApi } from "./useEinv";
import type { WordKey } from "./words";
import x from "./einvoice.module.css";
import l from "../ledger/ledger.module.css";

/** An amount of dirhams typed by a person, or null when it is not one. */
function tryRevenue(text: string): Fils | null {
  if (text.trim() === "") return null;
  try { return parseAmountInput(text); } catch { return null; }
}

/** `#/einvoice`: counts, the dates with their sources, the report. */
export function Readiness(p: { api: EinvApi }) {
  const { api } = p;
  const { say, checked, today } = api;
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  const [text, setText] = useState("");
  const typed = tryRevenue(text);
  const revenue = hidden ? null : typed;
  const bad = text.trim() !== "" && typed === null && !hidden;
  const rows = useMemo(() => dateRows(today), [today]);
  const mine = bandFor(revenue, today);
  const failing = checked.docs.length - checked.clean;
  const version = rows[0]?.packVersion ?? "";
  const filename = `einvoice-readiness-${today}.pdf`;
  return (
    <Frame api={api} at="" title={say("r.title")} lede={say("r.lede")}>
      <ul className={x.tiles}>
        {([["r.invoices", checked.docs.length], ["r.clean", checked.clean],
          ["r.failing", failing]] as [WordKey, number][]).map(([k, n]) => (
          k === "r.failing" ? (
            // The invoices with something to fix have their own list.
            <LinkItem key={k} className={x.tile}
              href={hrefOf("einvoice", "checks")}>
              <span className={l.note}>{say(k)}</span>
              <span className={x.tileNum}>{n}</span>
            </LinkItem>
          ) : (
            // Counts of all and of clean invoices: no list page holds
            // them, so these two are information only.
            <li key={k} className={x.tile} data-static="">
              <span className={l.note}>{say(k)}</span>
              <span className={x.tileNum}>{n}</span>
            </li>)))}
      </ul>
      <section className={l.card} aria-label={say("r.checks")}>
        <h2 className={l.h2}>{say("r.checks")}</h2>
        <div className={x.scroll}>
          <table className={`${l.table} ${x.wide}`}>
            <thead><tr>
              <th scope="col">{say("r.col.check")}</th>
              <th scope="col">{say("r.col.passed")}</th>
              <th scope="col">{say("r.col.failing")}</th>
            </tr></thead>
            <tbody>
              {checked.rows.map((r) => (
                <tr key={r.check} data-check={r.check}>
                  <th scope="row">{say(`c.${r.check}` as WordKey)}
                    <span className={l.note}>
                      {say(`c.${r.check}.d` as WordKey)}</span></th>
                  <td><Explainable explanation={checkExplanation(r, say)}>
                    {r.passed} / {r.total}</Explainable></td>
                  <td>{r.failing}</td>
                </tr>))}
            </tbody>
          </table>
        </div>
        <div className={l.acts}>
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("einvoice", "checks")}>{say("r.openChecks")}</a>
        </div>
      </section>
      <section className={l.card} aria-label={say("r.dates")}>
        <h2 className={l.h2}>{say("r.dates")}</h2>
        <p className={l.note}>{say("r.datesLede", { version })}</p>
        <div className={l.field}>
          <label htmlFor="ei-revenue">{say("r.revenue")}</label>
          <input id="ei-revenue" className={l.input} inputMode="decimal"
            dir="ltr" value={hidden ? MONEY_MASK : text} readOnly={hidden}
            onChange={(e) => setText(e.target.value)} />
          <span className={l.note}>{say("r.revenueHelp")}</span>
        </div>
        {bad && <p className={l.alert} role="alert">{say("r.revenueBad")}</p>}
        <p className={x.result} data-einv="band">
          {say(`r.band.${mine.band}` as WordKey)}</p>
        <div className={x.scroll}>
          <table className={`${l.table} ${x.wide}`}>
            <thead><tr>
              <th scope="col">{say("r.col.rule")}</th>
              <th scope="col">{say("r.col.value")}</th>
              <th scope="col">{say("r.col.status")}</th>
            </tr></thead>
            <tbody>
              {rows.map((r) => {
                const value = valueText(r, api.day, say);
                const ex = dateExplanation(r, value, say);
                const money = r.key === "largeRevenueThresholdFils" &&
                  typeof r.value === "number";
                return (
                  <tr key={r.key} data-rule={r.key}>
                    <th scope="row">{say(`d.${r.key}` as WordKey)}
                      {r.band !== null && r.band === mine.band && (
                        <span className={`${x.chip} ${l.note}`}>
                          {say("r.yours")}</span>)}</th>
                    <td><Explainable explanation={ex}>
                      {money ? <Money value={fils(BigInt(r.value as number))}
                        size="sm" tween={false} /> : value}
                    </Explainable></td>
                    <td>{say(`st.${r.status}` as WordKey)}</td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>
        <div className={l.acts}>
          <DownloadPdf label={say("r.pdf")} filename={filename}
            doc={() => readinessPdf(api, rows)}
            onRun={() => api.add({ kind: "export", format: "pdf",
              scope: "all", onlyPassing: false,
              invoices: checked.docs.length, file: filename, checksum: "",
              bytes: 0 })} />
        </div>
      </section>
    </Frame>
  );
}
