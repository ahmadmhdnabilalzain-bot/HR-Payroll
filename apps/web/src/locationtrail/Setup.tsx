import { useState } from "react";
import { retentionOk } from "@payroll/time-client/clock";
import { ExplainLink } from "../components/explain";
import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import { Button } from "../ui/Button";
import { Card, SectionHeader, StatTile, StatusChip } from "../ui/kit";
import { PageHead } from "../ui/templates";
import { purgeExplain, storedExplain } from "./explain";
import { mayChangeSetup } from "./model";
import { PrivacyNote } from "./Parts";
import { purgePreview } from "./state";
import { useTrail } from "./useTrail";
import s from "./locationtrail.module.css";

/**
 * `#/trail/setup` (HR acts, the General manager reads): the company
 * switch, off by default; the retention limit (1 to 90 days) and
 * "delete samples older than"; the privacy note.
 */
export function Setup() {
  const { t, lang, w, date, dispatch, state, readOnly } = useTrail();
  const may = mayChangeSetup(state.role, readOnly);
  const [text, setText] = useState(String(w.retentionDays));
  const days = Number(text);
  const ok = text.trim() !== "" && retentionOk(days);
  const preview = purgePreview(w, date);
  const stored = w.samples.length + w.archived.length;
  return (
    <div className={s.page}>
      <PageHead title={t("locationtrail.title")}
        lede={t("locationtrail.setupLede")}
        actions={<a className={s.link} href={hrefOf("trail", "people")}>
          {t("locationtrail.back")}</a>} />
      <Card as="section" labelledBy="lt-switch" container>
        <div className={s.body}>
          <SectionHeader level={2} id="lt-switch"
            title={t("locationtrail.switchTitle")} />
          <p role="status">
            <StatusChip tone={w.companyOn ? "positive" : "neutral"}>{t(
              w.companyOn ? "locationtrail.switchOn"
                : "locationtrail.switchOff")}</StatusChip>
          </p>
          {may ? (
            <div className={s.row}>
              <Button variant={w.companyOn ? "secondary" : "primary"}
                aria-pressed={w.companyOn}
                onClick={() => dispatch({ type: "lt-company",
                  on: !w.companyOn, date })}>
                {t(w.companyOn ? "locationtrail.turnOff"
                  : "locationtrail.turnOn")}</Button>
            </div>
          ) : <p className={s.muted}>{t("locationtrail.readOnly")}</p>}
        </div>
      </Card>
      {/* Information, one field and one action: no page behind it. */}
      <Card as="section" labelledBy="lt-ret" container>
        <div className={s.body}>
          <SectionHeader level={2} id="lt-ret"
            title={t("locationtrail.retentionTitle")} />
          <p className={s.text}>{t("locationtrail.retentionText",
            { days: w.retentionDays })}</p>
          {may && (
            <>
              <label className={s.field}>
                {t("locationtrail.retentionLabel")}
                <input type="number" inputMode="numeric" min={1} max={90}
                  step={1} value={text}
                  onChange={(e) => setText(e.target.value)} /></label>
              {!ok && <p className={s.muted} role="alert">
                {t("locationtrail.retentionBad")}</p>}
              <div className={s.row}>
                <Button variant="secondary" disabled={!ok ||
                  days === w.retentionDays}
                  onClick={() => dispatch({ type: "lt-retention", days,
                    date })}>{t("locationtrail.retentionSave")}</Button>
              </div>
            </>
          )}
          <div className={s.figures}>
            <StatTile flat label={t("locationtrail.storedLabel")}
              value={stored} />
          </div>
          <ExplainLink explanation={storedExplain(t, w)}>
            {t("locationtrail.why")}</ExplainLink>
          <SectionHeader level={3} title={t("locationtrail.purgeTitle")} />
          <p className={s.muted} role="status">{preview.removed === 0
            ? t("locationtrail.purgeNone", { days: w.retentionDays })
            : t("locationtrail.purgeText", { count: preview.removed,
              date: formatDate(preview.cutoff, lang) })}</p>
          <ExplainLink explanation={purgeExplain(t, { stored,
            removed: preview.removed, cutoff: formatDate(preview.cutoff,
              lang) })}>{t("locationtrail.why")}</ExplainLink>
          {may && (
            <div className={s.row}>
              <Button variant="secondary" disabled={preview.removed === 0}
                onClick={() => dispatch({ type: "lt-purge", date })}>
                {t("locationtrail.purgeAction",
                  { days: w.retentionDays })}</Button>
            </div>
          )}
        </div>
      </Card>
      <PrivacyNote />
    </div>
  );
}
