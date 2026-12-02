import { useState } from "react";
import type { ReconPeriod } from "../demo/data/recon-types";
import { useDemo } from "../demo/state";
import { formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { mayPrepare, useRecon, useWho } from "./model";
import s from "./recon.module.css";
import { payrollBank } from "../tenant/say";
import { FeedLink, ReconRead } from "../bankfeed/ReconRead";

/**
 * "Load bank statement": a simulated import. The period's demo file
 * is already picked (the period opens prepared); the other demo files
 * can be chosen by name. Nothing is uploaded: the file name, its size
 * and the lines found are shown, then the matching runs at once.
 */
export function LoadStep(p: { period: ReconPeriod }) {
  const { lang, t } = useLocale();
  const toast = useToast();
  const who = useWho();
  const { data, state, dispatch } = useDemo();
  const r = useRecon(p.period);
  const files = data.recon.files();
  const [pick, setPick] = useState(files.find((f) => f.period === p.period)
    ?.name ?? "");
  const chosen = files.find((f) => f.name === pick);
  const fits = chosen?.period === p.period;
  if (r.locked) return null;
  if (r.loaded !== null) {
    return (
      <Card container as="section" pad="md"
          ariaLabel={t("swRecon.loadStatement")}>
        <div className={s.cardHead}>
          <SectionHeader level={2} title={t("swRecon.loadStatement")} />
          {mayPrepare(state) && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => {
                dispatch({ type: "recon-unload", period: p.period });
                toast.show(t("swRecon.loadTakenBack"), () => dispatch(
                  { type: "recon-load", period: p.period,
                    loaded: r.loaded! }));
              }}>{t("swRecon.loadTakeBack")}</button>
          )}
        </div>
        <p className={s.note}><span className={s.mono}>{r.loaded.file}
        </span>: {t("swRecon.loadFound", {
          n: formatNumber(r.statement.lines.length, lang),
          who: data.employee(r.loaded.by).name.en })}</p>
        <FeedLink />
      </Card>
    );
  }
  return (
    <Card container as="section" pad="md" ariaLabel={t("swRecon.loadTitle")}>
      <SectionHeader level={2} title={t("swRecon.loadTitle")} />
      <p className={s.note}>
        {t("swRecon.loadLede", { bank: payrollBank() })}</p>
      <ul className={s.files}>
        {files.map((f) => (
          <li key={f.name}>
            <button type="button" className={s.file}
              aria-pressed={pick === f.name} onClick={() => setPick(f.name)}>
              <span className={s.mono}>{f.name}</span>
              <span className={s.note}>{t("swRecon.loadFileMeta", {
                kb: formatNumber(f.sizeKb, lang),
                n: formatNumber(f.lines, lang) })}</span>
            </button>
          </li>
        ))}
      </ul>
      {!fits && (
        <p className={s.note} role="status">
          {t("swRecon.loadWrongMonth", { label: r.label })}</p>
      )}
      {mayPrepare(state) ? (<>
        <div className={s.acts}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!fits} onClick={() => {
              dispatch({ type: "recon-load", period: p.period,
                loaded: { ...who, file: pick } });
              toast.show(t("swRecon.loadDone"), () => dispatch(
                { type: "recon-unload", period: p.period }));
            }}>{t("swRecon.loadAndMatch")}</button>
        </div>
        <ReconRead /></>
      ) : (
        <p className={s.note}>{t("swRecon.loadHr")}</p>
      )}
    </Card>
  );
}
