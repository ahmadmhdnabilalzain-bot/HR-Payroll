import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import type { RecordTab } from "../ui/templates";
import { punchesOf } from "./model";
import { atText, dirWord } from "./words";
import s from "./devices.module.css";

/**
 * The register's tab for one person: punches matched from attendance
 * devices, each with its device as the source. No tab while there is
 * none, so the default story's register is unchanged.
 */
export function useDevicePunchTabs(employeeId: string): RecordTab[] {
  const { t } = useLocale();
  const { state } = useDemo();
  const list = punchesOf(state, employeeId);
  if (list.length === 0) return [];
  return [{ id: "devices", label: t("devices.tabPunches",
    { n: list.length }), render: () => (
    <Card container pad="md">
    <div className={s.block}>
      <p className={s.muted}>{t("devices.tabNote")}</p>
      <ul className={s.list} aria-label={t("devices.navPunches")}
        data-testid="dev-register">
        {list.map((p) => (
          <li key={p.id} className={s.line}>
            <span>{atText(p.at)}</span>
            <span>{dirWord(p.direction, t)}</span>
            <span>{p.badge}</span>
            <span />
            <span>{t("devices.colSource")}:{" "}
              <a href={hrefOf("devices", "device", p.deviceCode)}>
                {t("devices.fromDevice", { code: p.deviceCode })}</a></span>
            <span />
          </li>))}
      </ul>
    </div>
    </Card>) }];
}
