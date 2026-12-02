import { ExplainLink } from "../components/explain";
import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import type { MessageKey } from "../i18n/t";
import { Card } from "../ui/kit";
import { FilterList, PageHead } from "../ui/templates";
import { agreedExplain } from "./explain";
import {
  consentCounts,
  peopleRows,
  timeText,
  trailOf,
  type ConsentWord,
  type PersonRow,
} from "./model";
import { TrailList } from "./Parts";
import { useTrail } from "./useTrail";
import s from "./locationtrail.module.css";

const WORD: Record<ConsentWord, MessageKey> = {
  none: "locationtrail.cNone", agreed: "locationtrail.cAgreed",
  withdrawn: "locationtrail.cWithdrawn",
};

/**
 * `#/trail/people` (HR and the General manager only): everyone on
 * file with their agreement and today's points; each row opens that
 * person's day trail. The route checks the role before this draws.
 */
export function People() {
  const { t, lang, w, date, data } = useTrail();
  const rows = peopleRows(w, data, date, lang);
  const c = consentCounts(w);
  const since = (r: PersonRow): string => r.since === null ? ""
    : ` (${timeText(r.since)}, ${formatDate(r.since.slice(0, 10), lang)})`;
  return (
    <Card pad="sm">
      <FilterList<PersonRow> title={t("locationtrail.peopleTitle")}
        lede={t("locationtrail.peopleLede")}
        meta={(
          <div className={s.row}>
            <span className={s.muted}>{t("locationtrail.agreedLabel")}:{" "}
              {c.agreed}</span>
            <ExplainLink explanation={agreedExplain(t, c)}>
              {t("locationtrail.why")}</ExplainLink>
            <a className={s.link} href={hrefOf("trail", "setup")}>
              {t("locationtrail.toSetup")}</a>
          </div>)}
        rows={rows} rowKey={(r) => r.employeeId}
        searchText={(r) => r.name}
        rowHref={(r) => hrefOf("trail", "person", r.employeeId)}
        segments={[
          { id: "all", label: t("locationtrail.segAll"), match: () => true },
          { id: "agreed", label: t("locationtrail.segAgreed"),
            match: (r) => r.consent === "agreed" },
        ]}
        columns={[
          { key: "p", label: t("locationtrail.colPerson"),
            render: (r) => r.name },
          { key: "c", label: t("locationtrail.colConsent"),
            render: (r) => `${t(WORD[r.consent])}${since(r)}` },
          { key: "n", label: t("locationtrail.colPoints"), end: true,
            render: (r) => String(r.points) },
        ]}
        empty={t("locationtrail.peopleEmpty")} />
    </Card>
  );
}

/** `#/trail/person/<id>` (HR and the General manager): one trail. */
export function Person(p: { id: string }) {
  const { t, lang, w, date, data } = useTrail();
  const name = data.employee(p.id).name[lang];
  return (
    <div className={s.page}>
      <PageHead title={t("locationtrail.personTitle", { name })}
        lede={t("locationtrail.personLede", { name,
          date: formatDate(date, lang) })}
        crumbs={[{ label: t("locationtrail.back"),
          href: hrefOf("trail", "people") }]} />
      <TrailList rows={trailOf(w, p.id, date)} who={name} />
    </div>
  );
}
