import { Explainable } from "../components/explain";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { KeyValues } from "../ui/templates";
import { errorsExplanation } from "./explain";
import { health } from "./model";
import { atText } from "./words";
import s from "./readersync.module.css";

/**
 * The IT health tile: the last sync and the error count (punch errors
 * plus failed runs no one has tried again). Shown to the IT manager
 * only; it names no person and no pay.
 */
export function HealthTile() {
  const { t } = useLocale();
  const { state } = useDemo();
  if (state.role !== "it") return null;
  const h = health(state);
  const last = h.lastStatus === null ? t("readersync.never")
    : t(h.lastStatus === "ok" ? "readersync.statusOk"
      : "readersync.statusFailed");
  return (
    <section className={s.tile} aria-labelledby="rs-health-h"
      data-testid="rs-health">
      <h2 id="rs-health-h" className={s.h2}>
        {t("readersync.healthTitle")}</h2>
      <p className={s.muted}>{t("readersync.healthLede")}</p>
      <KeyValues items={[
        { label: t("readersync.healthLast"),
          value: atText(h.lastSyncAt, t) },
        { label: t("readersync.healthStatus"), value: last },
        { label: t("readersync.healthErrors"), value: (
          <Explainable explanation={errorsExplanation(h, t)}>
            {String(h.errorCount)}</Explainable>) },
      ]} />
    </section>
  );
}
