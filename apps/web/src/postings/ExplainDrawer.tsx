import { useLocale } from "../i18n/LocaleProvider";
import { formatDate } from "../i18n/format";
import { Drawer } from "../ui/Drawer";
import type { Scored } from "./match";
import { listWord } from "./words";
import s from "./postings.module.css";

/**
 * "Why this score": every point of the score, the rule it came from
 * and the consent that lets HR write to the person. Plain lines, so a
 * reader can add them up.
 */
export function ExplainDrawer(p: { hit: Scored | null; role: string;
  until: string | null; onClose(): void }) {
  const { t, lang } = useLocale();
  const h = p.hit;
  return (
    <Drawer open={h !== null} onClose={p.onClose}
      title={t("postings.explainTitle", { person: h?.who.name ?? "" })}
      lede={t("postings.explainLede", { role: p.role })}>
      {h !== null && (
        <ul className={s.explain}>
          <li>{h.parts.sameJob > 0 ? t("postings.exSameJob",
            { pts: h.parts.sameJob }) : t("postings.exNotSameJob")}</li>
          <li>{h.parts.shared.length > 0 ? t("postings.exSkills", {
            list: listWord(t, h.parts.shared, lang),
            pts: h.parts.skills }) : t("postings.exNoSkills")}</li>
          <li>{h.parts.sameDept > 0 ? t("postings.exDept",
            { pts: h.parts.sameDept }) : t("postings.exNotDept")}</li>
          <li className={s.total}>{t("postings.exTotal",
            { score: h.score })}</li>
          <li className={s.quiet}>{t("postings.rule")}</li>
          <li>{t("postings.exLast", { role: h.who.roleText })}</li>
          <li>{h.who.source === "pool" && p.until !== null
            ? t("postings.exBasisPool", { date: formatDate(p.until, lang) })
            : t("postings.exBasisAlumni")}</li>
        </ul>)}
    </Drawer>
  );
}
