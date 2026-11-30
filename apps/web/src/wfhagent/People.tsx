import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import type { MessageKey } from "../i18n/t";
import { Empty, PageHead } from "../ui/templates";
import { NeverCaptured } from "./Consent";
import { Evidence } from "./Evidence";
import { evidenceOf, peopleOf } from "./model";
import { Retention } from "./Retention";
import type { WfhConsentRow } from "./state";
import { useWfh } from "./useWfh";
import s from "./wfhagent.module.css";

const DECISION: Record<WfhConsentRow["decision"], MessageKey> = {
  granted: "wfh.decisionGranted", declined: "wfh.decisionDeclined",
  withdrawn: "wfh.decisionWithdrawn",
};

/**
 * `#/wfh-agent/people` (HR and the General manager): everyone who has
 * decided, with their decision and stored days; each opens that
 * person's daily totals. The retention limit is set here.
 */
export function People() {
  const { t, lang, w, asOf, data } = useWfh();
  const rows = peopleOf(w, asOf);
  return (
    <div className={s.page}>
      <PageHead title={t("wfh.peopleTitle")} lede={t("wfh.peopleLede")} />
      <NeverCaptured />
      {/* Each person row below links to their page; the tile is a list. */}
      <section className={s.card} aria-labelledby="wfh-people"
        data-static="">
        <h2 id="wfh-people" className={s.title}>{t("wfh.back")}</h2>
        {rows.length === 0
          ? <Empty compact title={t("wfh.peopleEmpty")} /> : (
          <ul className={s.days}>
            {rows.map((r) => (
              <li key={r.employeeId} className={s.day}>
                <a className={s.barLink} href={hrefOf("wfh-agent", "person",
                  r.employeeId)}>{data.employee(r.employeeId).name[lang]}
                </a>
                <dl className={s.figures}>
                  <div><dt>{t("wfh.colDecision")}</dt>
                    <dd>{t(DECISION[r.consent.decision])},{" "}
                      {formatDate(r.consent.on, lang)}</dd></div>
                  <div><dt>{t("wfh.colDays")}</dt><dd>{r.days}</dd></div>
                  <div><dt>{t("wfh.colActive")}</dt>
                    <dd>{t("wfh.minutes", { count: r.activeMinutes })}</dd>
                  </div>
                  <div><dt>{t("wfh.colSource")}</dt>
                    <dd>{t("wfh.demoLabel")}</dd></div>
                </dl>
              </li>))}
          </ul>)}
      </section>
      <Retention edit />
    </div>
  );
}

/** `#/wfh-agent/person/<id>`: one person's daily totals, no hours. */
export function Person(p: { id: string }) {
  const { t, lang, w, asOf, data } = useWfh();
  const name = data.employee(p.id).name[lang];
  return (
    <div className={s.page}>
      <PageHead title={t("wfh.personTitle", { name })}
        lede={t("wfh.personNote")}
        crumbs={[{ label: t("wfh.back"),
          href: hrefOf("wfh-agent", "people") }]} />
      <Evidence rows={evidenceOf(w, p.id, asOf)} who={name}
        detail={false} />
    </div>
  );
}
