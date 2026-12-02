import { TAMPER_AT } from "../../demo/audit-state";
import { useDemo } from "../../demo/state";
import { useMaskText } from "../../ui/mask";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey, T } from "../../i18n/t";
import { FilterList } from "../../ui/templates";
import { Card, StatusChip, type KitTone } from "../../ui/kit";
import type { PdfDoc } from "../../pdf";
import b from "../../ui/button.module.css";
import { AuditChanges } from "../../auditdiff/AuditChanges";
import { useReportsSource } from "../load";
import type { AuditCheck, AuditView } from "../types";
import s from "../Audit.module.css";
import own from "./screens.module.css";

const GROUPS: [string, string[], MessageKey][] = [
  ["Pay", ["Pay"], "swReports.auGrpPay"],
  ["People", ["People", "Time off"], "swReports.auGrpPeople"],
  ["Setup", ["Access", "Setup"], "swReports.auGrpSetup"]];

export function statusText(c: AuditCheck | null, tampered: boolean,
  t: T): string {
  if (c === null) {
    return tampered ? t("swReports.auEdited", { n: TAMPER_AT })
      : t("swReports.auNotChecked");
  }
  return c.ok ? t("swReports.auOk", { n: c.checked })
    : t("swReports.auBroken", { n: c.brokenAt ?? "" });
}

const PAY_WORDS = /\b(pay|payslip|salary|salaries|bank|iban|wage)\b/i;

/** A trail row that a support seat may not see: the Pay group, or any
 * row whose own words name pay or a bank account. */
export const isPayRow = (r: AuditView): boolean => r.area === "Pay" ||
  PAY_WORDS.test(`${r.action} ${r.summary} ${r.subject}`);

/** Audit trail (LF): every entry, the chain check, and a tamper demo. */
export function Audit() {
  const src = useReportsSource();
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const LEDE = t("swReports.auLede");
  const mask = useMaskText();
  const trail = src.auditWith(state.auditAdded);
  const check = state.auditCheck;
  const tampered = state.auditTampered;
  /* Emirates ID shown in full: written down at once, newest first.
     These are not part of the checked chain (they hold no fingerprint). */
  const whoOf = (id: string): string => {
    const p = data.people.person(id);
    return p === null ? id : `${p.name[lang]}, ${p.role[lang]}`;
  };
  const shown: AuditView[] = state.eidLog.map((e, i) => ({
    id: `eid-${i}`, seq: 10000 + i, when: formatDate(e.on, lang),
    who: whoOf(e.by), area: "People",
    action: t("swReports.auEidAction"),
    summary: t("swReports.auEidSummary"),
    subject: data.people.person(e.employeeId)?.name[lang] ?? e.employeeId,
    shortHash: t("swReports.auNotChained"), shortPrev: "" })).reverse();
  // A support seat sees no Pay-group rows, and no row whose words name
  // pay or a bank account (security review, B3). The chain is still
  // checked on every entry: this only hides rows from the screen.
  // The chain is kept oldest first; the newest line is shown first.
  const newest = [...trail.rows].reverse();
  const visible = state.supportId === null ? newest
    : newest.filter((r) => !isPayRow(r));
  // Amounts in entry text are masked for display only; the chain is
  // checked on the entries as written.
  const rows: AuditView[] = [...shown, ...visible.map((r) => ({ ...r,
    summary: mask(tampered && r.seq === TAMPER_AT
      ? t("swReports.auEditedSuffix", { summary: r.summary })
      : r.summary), subject: mask(r.subject) }))];
  // The chain's state as a status chip: a word and an icon, with the
  // tone (never colour alone). An edited chain not yet checked is flagged.
  const tone: KitTone = check === null ? (tampered ? "attention" : "neutral")
    : check.ok ? "positive" : "critical";
  return (
    <>
    <FilterList<AuditView> title={t("swReports.shAuditTrail")}
      lede={LEDE} rows={rows}
      rowKey={(r) => r.id}
      searchText={(r) => `${r.who} ${r.action} ${r.summary} ${r.subject}`}
      segments={[{ id: "all", label: t("swReports.shAll"),
        match: () => true },
        ...GROUPS.map(([id, areas, key]) => ({ id, label: t(key),
          match: (r: AuditView) => areas.includes(r.area) }))]}
      columns={[
        { key: "what", label: t("swReports.shWhatHappened"), render: (r) => (
          <span className={s.what}><span>{r.action}</span>
            <span className={s.sub}>{r.summary}</span></span>) },
        { key: "who", label: t("swReports.shWho"), render: (r) => r.who },
        { key: "when", label: t("swReports.shWhen"), render: (r) => r.when },
        { key: "area", label: t("swReports.auColArea"), render: (r) => r.area },
        { key: "hash", label: t("swReports.auColFingerprint"), end: true,
          render: (r) => (
          <span className={s.hash}>{r.shortHash}</span>) }]}
      pdf={(shown): PdfDoc => ({ kind: "list",
        title: t("swReports.shAuditTrail"),
        subtitle: LEDE, landscape: true,
        meta: [[t("swReports.auChain"), statusText(check, tampered, t)],
          [t("swReports.auEntries"), shown.length]],
        sections: [{ table: { columns: [t("swReports.shWhatHappened"),
          t("swReports.auDetail"), t("swReports.shWho"),
          t("swReports.shWhen"), t("swReports.auColArea"),
          t("swReports.auColFingerprint")], rows: shown.map((r) => [r.action,
          r.summary, r.who, r.when, r.area, r.shortHash]) } }] })}
      empty={t("swReports.auEmpty")}
      meta={(
        <div className={s.chain}>
          <span className={own.chainStatus} role="status">
            <StatusChip tone={tone}>
              {statusText(check, tampered, t)}
            </StatusChip>
          </span>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => dispatch({ type: "audit-tamper",
              on: !tampered })}>
            {tampered ? t("swReports.auRestore") : t("swReports.auEdit")}
          </button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => dispatch({ type: "audit-check",
              result: trail.verify(tampered ? TAMPER_AT : null) })}>
            {t("swReports.shCheckChain")}</button>
        </div>
      )} />
    <Card as="div" pad="md" className={s.diff}>
      <AuditChanges />
    </Card>
    </>
  );
}
