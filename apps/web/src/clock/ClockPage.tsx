import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { ClockCard } from "./ClockCard";
import s from "./clock.module.css";

/** `#/me/clock`: the clock on its own page, with the month one tap away. */
export function ClockPage() {
  const { t } = useLocale();
  return (
    <div className={s.page}>
      <PageHead title={t("swMisc.clockLogAttendance")}
        lede={t("swMisc.clockPageLede")} />
      <ClockCard />
      <div className={s.row}>
        <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("me", "attendance")}>
          {t("swMisc.clockMyAttendance")}</a>
      </div>
    </div>
  );
}
