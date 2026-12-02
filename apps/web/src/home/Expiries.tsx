import type { DocumentExpiry } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDayMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit/Card";
import { SectionHeader } from "../ui/kit/SectionHeader";
import { RowLink } from "../ui/RowLink";
import s from "./Side.module.css";

/** Documents expiring within 60 days, soonest first (from the data);
 * an expired one reads "Expired" (bb6: the feed has expired papers). */
const WINDOW_DAYS = 60;
/** Fewer days than this reads as urgent. */
const URGENT_DAYS = 14;

export function Expiries() {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const list = data.documents().filter((d) => d.daysLeft <= WINDOW_DAYS);
  return (
    <Card as="section" labelledBy="expiries-title" pad="md" container
      className={s.panel}>
      <SectionHeader id="expiries-title" title={t("home.expiriesTitle")}
        sub={t("home.expiriesSub")} />
      <ul className={s.list}>
        {list.map((d) => (
          <li key={d.id}>
            <ExpiryRow d={d} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** One document: the whole row opens the person's documents. */
function ExpiryRow(p: { d: DocumentExpiry }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const d = p.d;
  return (
    <RowLink href={hrefOf("people", "files", "documents",
      d.employeeId)} className={`${s.row} ${s.linkRow}`}>
      <div className={s.main}>
        <span className={s.what}>
          {data.employee(d.employeeId).name[lang]}
        </span>
        <span className={s.meta}>
          {d.kind[lang]}
          {" · "}
          <span className="tabular">
            {formatDayMonth(d.expiresOn, lang)}
          </span>
        </span>
      </div>
      <span className={`${s.days} tabular`}
        data-urgent={d.daysLeft < URGENT_DAYS}>
        {t("home.daysLeft", { count: d.daysLeft })}
      </span>
    </RowLink>
  );
}
