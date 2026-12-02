import { useState } from "react";
import type { Fils } from "@payroll/engine";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { mayAct } from "./access";
import { contractorRows, PROMPT_AT, type ContractorRow } from "./contractors";
import { addDaysIso } from "./source";
import { Basis, Page, Strip, useAct, useOps } from "./ui";
import s from "./ops.module.css";
import {
  Avatar, Card, SectionHeader, StatusChip,
} from "../../ui/kit";

/**
 * `#/intel/contractors`: signals to review in a contractor's
 * arrangement. It is a prompt for HR and legal, never a conclusion
 * about anyone's status. Amounts go through Money (Hide amounts masks
 * them); the IT manager has no access.
 */
export function ContractorsPage() {
  const c = useOps();
  const { t } = useLocale();
  const rows = contractorRows(c);
  return (
    <Page id="intel-ct" title={t("swIntelOps.ctTitle")}
      lede={t("swIntelOps.ctLede")}>
      <Strip items={[[t("swIntelOps.ctContractors"), rows.length],
        [t("swIntelOps.ctStripWith", { n: String(PROMPT_AT) }),
          rows.filter((r) => r.prompt).length],
        [t("swIntelOps.ctStripBooked"), rows.filter((r) =>
          r.state === "booked").length]]} />
      <ul className={s.list} aria-label={t("swIntelOps.ctContractors")}>
        {rows.map((r) => <Row key={r.id} r={r} />)}
        {rows.length === 0 && (
          <li className={s.muted}>{t("swIntelOps.ctNone")}</li>)}
      </ul>
      <Basis>{t("swIntelOps.ctBasis")}</Basis>
    </Page>
  );
}

function Row(p: { r: ContractorRow }) {
  const c = useOps();
  const act = useAct();
  const { t } = useLocale();
  const r = p.r;
  const [reason, setReason] = useState("");
  const can = mayAct(c.viewer);
  return (
    <Card as="li" variant="flat" pad="md" container>
      <div className={s.cardHead}>
        <div className={s.personHead}>
          <Avatar id={r.id} name={r.name} size={32} />
          <SectionHeader level={3} title={r.name} />
        </div>
        <StatusChip tone={r.prompt ? "attention" : "neutral"}>
          {t("swIntelOps.ctPill",
            { n: String(r.signals.length), of: String(r.of) })}</StatusChip>
      </div>
      <p className={s.meta}>{t("swIntelOps.ctMeta", { work: r.work,
        since: r.startedOn, months: String(r.months) })}</p>
      <ul>
        {r.signals.map((x) => (
          <li key={x.id}><strong>{x.label}.</strong>{" "}
            <span className={s.meta}>{x.basis}</span></li>))}
        {r.signals.length === 0 && (
          <li className={s.muted}>{t("swIntelOps.ctNoSignals")}</li>)}
      </ul>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">
            {t("swIntelOps.ctCaption", { name: r.name })}</caption>
          <thead><tr><th scope="col">{t("swIntelOps.ctColMonth")}</th>
            <th scope="col">{t("swIntelOps.ctColInvoice")}</th></tr></thead>
          <tbody>
            {r.invoices.map((i) => (
              <tr key={i.month}><td>{i.month}</td>
                <td><Money value={i.amount as Fils} size="sm" /></td></tr>))}
          </tbody>
        </table>
      </div>
      {r.state === "booked" && (
        <p role="status">{t("swIntelOps.ctBooked")}</p>)}
      {r.state === "declined" && (
        <p className={s.meta}>
          {t("swIntelOps.cmnDeclined", { reason: r.reason ?? "" })}</p>)}
      {r.state === "open" && r.signals.length > 0 && can && (
        <div className={s.form}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.book({ title: t("swIntelOps.ctTaskTitle",
              { name: r.name }), assigneeId: c.d.people.personas().hrId,
            dueDate: addDaysIso(c.asOf, 14), note: t("swIntelOps.ctTaskNote",
              { n: String(r.signals.length), list: r.signals.map((x) =>
                x.label).join("; ") }) }, (taskId) => ({ kind: "ct-prompt",
              contractorId: r.id, taskId }),
            t("swIntelOps.cmnReviewBooked"))}>
            {t("swIntelOps.ctPromptBtn")}</button>
          <label className={s.field}>
            <span>{t("swIntelOps.cmnReason")}</span>
            <input className={s.input} value={reason}
              onChange={(e) => setReason(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={reason.trim() === ""} onClick={() => act.log({
              kind: "ct-decline", contractorId: r.id,
              reason: reason.trim() }, t("swIntelOps.cmnPromptDeclined"))}>
            {t("swIntelOps.cmnDecline")}</button>
        </div>)}
    </Card>
  );
}
