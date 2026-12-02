import { fils, type Fils } from "@payroll/engine";
import { useId, useMemo, useState } from "react";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { parseAmountInput } from "../i18n/amount-input";
import { DownloadPdf } from "../pdf";
import { buttonClass } from "../ui/Button";
import { Card, SectionHeader, StatTile, StatusChip } from "../ui/kit";
import { CheckCircle2, FileText, TriangleAlert } from "../ui/kit/icons";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { Frame, Notice } from "./Common";
import { checkExplanation, dateExplanation, valueText } from "./explain";
import { readinessPdf } from "./pdf";
import { bandFor, dateRows } from "./readiness";
import type { EinvApi } from "./useEinv";
import type { WordKey } from "./words";
import x from "./einvoice.module.css";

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
  const ids = { checks: useId(), dates: useId() };
  return (
    <Frame api={api} at="" title={say("r.title")} lede={say("r.lede")}>
      <ul className={x.tiles}>
        {/* Counts of all and of clean invoices: no list page holds
            them, so these two are information only (data-static on
            the item, as the tile is inside a list of linked tiles). */}
        <li data-static=""><StatTile flat icon={FileText}
          label={say("r.invoices")} value={checked.docs.length} /></li>
        <li data-static=""><StatTile flat icon={CheckCircle2}
          tone="positive" label={say("r.clean")} value={checked.clean} />
        </li>
        {/* The invoices with something to fix have their own list. */}
        <li><StatTile href={hrefOf("einvoice", "checks")}
          icon={TriangleAlert} tone="attention" label={say("r.failing")}
          value={failing} /></li>
      </ul>
      <Card as="section" labelledBy={ids.checks} pad="md">
        <div className={x.stack}>
          <SectionHeader level={2} id={ids.checks} title={say("r.checks")} />
          <div className={x.scroll} role="region" tabIndex={0}
            aria-label={say("r.checks")}>
            <table className={x.table}>
              <thead><tr>
                <th scope="col">{say("r.col.check")}</th>
                <th scope="col">{say("r.col.passed")}</th>
                <th scope="col">{say("r.col.failing")}</th>
              </tr></thead>
              <tbody>
                {checked.rows.map((r) => (
                  <tr key={r.check} data-check={r.check}>
                    <th scope="row">{say(`c.${r.check}` as WordKey)}
                      <span className={x.note}>
                        {say(`c.${r.check}.d` as WordKey)}</span></th>
                    <td><Explainable explanation={checkExplanation(r, say)}>
                      {r.passed} / {r.total}</Explainable></td>
                    <td>{r.failing}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>
          <div className={x.actions}>
            <a className={buttonClass("secondary")}
              href={hrefOf("einvoice", "checks")}>{say("r.openChecks")}</a>
          </div>
        </div>
      </Card>
      <Card as="section" labelledBy={ids.dates} pad="md">
        <div className={x.stack}>
          <SectionHeader level={2} id={ids.dates} title={say("r.dates")} />
          <p className={x.note}>{say("r.datesLede", { version })}</p>
          <div className={x.field}>
            <label htmlFor="ei-revenue">{say("r.revenue")}</label>
            <input id="ei-revenue" className={x.input} inputMode="decimal"
              dir="ltr" value={hidden ? MONEY_MASK : text} readOnly={hidden}
              onChange={(e) => setText(e.target.value)} />
            <span className={x.note}>{say("r.revenueHelp")}</span>
          </div>
          {bad && <Notice alert>{say("r.revenueBad")}</Notice>}
          <p className={x.result} data-einv="band">
            {say(`r.band.${mine.band}` as WordKey)}</p>
          <div className={x.scroll} role="region" tabIndex={0}
            aria-label={say("r.dates")}>
            <table className={x.table}>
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
                          <>{" "}<StatusChip tone="accent">
                            {say("r.yours")}</StatusChip></>)}</th>
                      <td><Explainable explanation={ex}>
                        {money ? <Money value={fils(BigInt(r.value as
                          number))} size="sm" tween={false} /> : value}
                      </Explainable></td>
                      <td>{say(`st.${r.status}` as WordKey)}</td>
                    </tr>);
                })}
              </tbody>
            </table>
          </div>
          <div className={x.actions}>
            <DownloadPdf label={say("r.pdf")} filename={filename}
              doc={() => readinessPdf(api, rows)}
              onRun={() => api.add({ kind: "export", format: "pdf",
                scope: "all", onlyPassing: false,
                invoices: checked.docs.length, file: filename, checksum: "",
                bytes: 0 })} />
          </div>
        </div>
      </Card>
    </Frame>
  );
}
