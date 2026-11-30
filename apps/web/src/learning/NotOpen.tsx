import { useLocale } from "../i18n/LocaleProvider";
import { PageFoot, PageHead } from "../ui/templates";
import s from "./learning.module.css";

/** A page the role may not open, or a record that is not there. */
export function NotOpen(p: { missing?: boolean }) {
  const { t } = useLocale();
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="ln-h">
      <PageHead id="ln-h" title={t("learning.title")} />
      <p className={s.note} role="status">{p.missing === true
        ? t("learning.notFound") : t("learning.outside")}</p>
      <PageFoot />
    </section>
  );
}
