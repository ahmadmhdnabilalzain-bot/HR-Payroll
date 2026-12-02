import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import type { MessageKey } from "../i18n/t";
import {
  Avatar,
  Card,
  SectionHeader,
  StatusChip,
  type KitTone,
} from "../ui/kit";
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

const DECISION_TONE: Record<WfhConsentRow["decision"], KitTone> = {
  granted: "positive", declined: "neutral", withdrawn: "attention",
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
      {/* Each person row below links to their page; the card is a list. */}
      <Card as="section" labelledBy="wfh-people" container>
        <SectionHeader id="wfh-people" title={t("wfh.back")} />
        {rows.length === 0
          ? <Empty compact title={t("wfh.peopleEmpty")} /> : (
          <ul className={s.people}>
            {rows.map((r) => {
              const name = data.employee(r.employeeId).name[lang];
              return (
              <li key={r.employeeId} className={s.person}>
                <a className={s.personLink} href={hrefOf("wfh-agent",
                  "person", r.employeeId)}>
                  <Avatar id={r.employeeId} name={name} size={32} />
                  <span>{name}</span>
                </a>
                <dl className={s.personFigures}>
                  <div><dt>{t("wfh.colDecision")}</dt>
                    <dd><StatusChip tone={DECISION_TONE[r.consent.decision]}
                      quiet>{t(DECISION[r.consent.decision])}</StatusChip>,{" "}
                      {formatDate(r.consent.on, lang)}</dd></div>
                  <div><dt>{t("wfh.colDays")}</dt><dd>{r.days}</dd></div>
                  <div><dt>{t("wfh.colActive")}</dt>
                    <dd>{t("wfh.minutes", { count: r.activeMinutes })}</dd>
                  </div>
                  <div><dt>{t("wfh.colSource")}</dt>
                    <dd>{t("wfh.demoLabel")}</dd></div>
                </dl>
              </li>);
            })}
          </ul>)}
      </Card>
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
