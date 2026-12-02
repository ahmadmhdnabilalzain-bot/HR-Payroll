import { useLocale } from "../../i18n/LocaleProvider";
import { RETENTION_RULES_VERSION, retentionIndicators, type Indicator,
  type RetentionInput } from "./data";
import b from "../../ui/button.module.css";
import { Avatar, Card, SectionHeader } from "../../ui/kit";
import { Empty, PageHead } from "../../ui/templates";
import { canRetention } from "./access";
import { css as s, dayText, Mark, NotAvailable, Notice } from "./parts";
import { retentionInputs } from "./source";
import { useIntel, type Intel } from "./useIntel";

interface Row { input: RetentionInput; name: string; role: string;
  indicators: Indicator[] }

/** Who this viewer may see: HR, everyone; a manager, direct reports. */
function rowsFor(i: Intel): Row[] {
  const direct = (id: string): boolean =>
    i.d.people.person(id)?.approverId === i.viewer.me;
  return retentionInputs(i.d).filter((x) => i.viewer.role === "hr" ||
    direct(x.employeeId)).map((input) => ({ input,
    name: i.d.people.person(input.employeeId)?.name.en ?? input.employeeId,
    role: i.d.people.person(input.employeeId)?.role.en ?? "",
    indicators: retentionIndicators(input) }))
    .filter((r) => r.indicators.length > 0);
}

/**
 * `#/intel/retention`: indicators from HR-owned records, offered as a
 * prompt for a conversation. Rules kept here and in the data package:
 *  - the basis of every indicator is shown, with the rules version;
 *  - there is no score, no ranking and no number to send anyone;
 *  - nothing leaves this page (no export, no message, no notification);
 *  - nothing is done to the person automatically; HR records that a
 *    conversation happened (a human review, audited);
 *  - absence is shown as day counts; the sick-leave part is for HR only.
 * This is profiling under the PDPL, so the module is off for real
 * tenants until an impact assessment reference is recorded.
 */
export function RetentionPage() {
  const i = useIntel();
  const { t } = useLocale();
  if (!i.is.settings.flags.retention || !canRetention(i.viewer)) {
    return <NotAvailable />;
  }
  const rows = rowsFor(i);
  const hr = i.viewer.role === "hr";
  return (
    <section className={s.page} aria-labelledby="rt-h">
      <PageHead id="rt-h" title={hr ? t("swIntelPeople.retentionTitleHr")
          : t("swIntelPeople.retentionTitleTeam")}
        state={rows.length === 0 ? { word: t("swW2A.retentionNothing"),
          tone: "success" }
          : { word: t("swW2A.retentionStateLook", { n: rows.length }),
            tone: "warning" }}
        lede={t("swIntelPeople.retentionLede")}
        back={{ label: t("swIntelPeople.pulseBackHome"), href: "#/home" }} />
      <Notice strong title={t("swIntelPeople.retentionHowTitle")}>
        {t("swIntelPeople.retentionHowBody")}</Notice>
      <p className={s.muted}>{t("swIntelPeople.retentionRules",
        { version: RETENTION_RULES_VERSION })} {hr
        ? t("swIntelPeople.retentionSeeAll")
        : t("swIntelPeople.retentionSeeDirect")}</p>
      {rows.length === 0 ? <Empty compact
        title={t("swW2A.retentionNothing")} /> : (
        <ul className={s.list}>
          {rows.map((r) => <Person key={r.input.employeeId} i={i} r={r}
            hr={hr} />)}
        </ul>)}
    </section>
  );
}

function Person(p: { i: Intel; r: Row; hr: boolean }) {
  const { i, r } = p;
  const { t } = useLocale();
  const note = i.is.retentionNotes[r.input.employeeId];
  return (
    <Card as="li" variant="flat" pad="md" container>
      <div className={s.cardHead}>
        <div className={s.row}>
          <Avatar id={r.input.employeeId} name={r.name} size={32} />
          <SectionHeader level={2} title={r.name} />
        </div>
        <span className={s.muted}>{r.role}</span>
      </div>
      <ul className={s.list} aria-label={t("swIntelPeople.retentionWhyAria",
        { name: r.name })}>
        {r.indicators.map((x) => (
          <li key={x.id} className={s.item}>
            <span>{x.sentence}</span>
            <span className={s.muted}>{t("swIntelPeople.retentionWorkedOut",
              { inputs: x.inputs.join(", "), rule: x.rule })}</span>
          </li>))}
      </ul>
      {p.hr && r.input.sickDays > 0 && <p className={s.muted}>
        {t("swIntelPeople.retentionSick", { count: r.input.sickDays })}</p>}
      {note === undefined ? (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              i.do({ type: "retention-note", employeeId: r.input.employeeId,
                note: { on: i.today, role: i.viewer.role,
                  outcome: "talked" } });
              i.audit("people.retention-talked", "Retention prompt",
                "A retention prompt was followed by a conversation.");
            }}>{t("swIntelPeople.retentionTalked")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              i.do({ type: "retention-note", employeeId: r.input.employeeId,
                note: { on: i.today, role: i.viewer.role,
                  outcome: "no-action" } });
              i.audit("people.retention-no-action", "Retention prompt",
                "A retention prompt was reviewed and no action was taken.");
            }}>{t("swIntelPeople.retentionNoAction")}</button>
        </div>
      ) : (
        <Mark state="done">{note.outcome === "talked"
          ? t("swIntelPeople.retentionHeld", { date: dayText(note.on) })
          : t("swIntelPeople.retentionReviewed",
            { date: dayText(note.on) })}</Mark>)}
    </Card>
  );
}
