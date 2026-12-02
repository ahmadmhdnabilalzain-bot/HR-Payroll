import { useState } from "react";
import {
  RETENTION_DEFAULT_DAYS,
  retentionStatus,
} from "@payroll/time-client/agent";
import { formatDate } from "../i18n/format";
import { Button } from "../ui/Button";
import { Card, SectionHeader } from "../ui/kit";
import { purgeCount } from "./model";
import { useWfh } from "./useWfh";
import s from "./wfhagent.module.css";

/**
 * The retention limit: the period in days, the product default shown,
 * and a preview of what a new period would move to the archive before
 * it is saved. HR and the General manager change it; everyone else
 * reads it. Nothing is deleted (LEDGER 24ak).
 */
export function Retention(p: { edit: boolean }) {
  const { t, lang, w, asOf, dispatch, state, me } = useWfh();
  const [text, setText] = useState(String(w.retentionDays));
  const days = Number(text);
  const ok = text.trim() !== "" && retentionStatus(days) === "ok";
  const preview = ok ? purgeCount(w, asOf, days) : null;
  const may = p.edit && !state.readOnly;
  // Information only, unless the limit can be set here (then the card
  // holds real controls: a container).
  return (
    <Card as="section" labelledBy="wfh-ret" informational={!may}
      container={may}>
      <SectionHeader id="wfh-ret" title={t("wfh.retentionTitle")} />
      <p className={s.text}>{t("wfh.retentionText", {
        days: w.retentionDays, default: RETENTION_DEFAULT_DAYS })}</p>
      {may && (
        <>
          <label className={s.field}>{t("wfh.retentionLabel")}
            <input inputMode="numeric" value={text}
              onChange={(e) => setText(e.target.value)} /></label>
          <p className={s.muted} role="status">{preview === null
            ? t("wfh.retentionBad") : preview.count === 0
              ? t("wfh.retentionNone", { days })
              : t("wfh.retentionPreview", { days, count: preview.count,
                from: formatDate(preview.keepFrom, lang) })}</p>
          <div className={s.row}>
            <Button variant="primary" disabled={preview === null}
              onClick={() => {
                if (preview === null) return;
                dispatch({ type: "wfha-retention", days,
                  keepFrom: preview.keepFrom, by: me, on: asOf });
              }}>{t("wfh.retentionSave")}</Button>
          </div>
        </>
      )}
    </Card>
  );
}
