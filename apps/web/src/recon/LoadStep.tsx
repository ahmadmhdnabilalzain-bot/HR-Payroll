import { useState } from "react";
import type { ReconPeriod } from "../demo/data/recon-types";
import { useDemo } from "../demo/state";
import { formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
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
  const { lang } = useLocale();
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
      <section className={s.card} aria-label="Bank statement">
        <div className={s.cardHead}>
          <h2 className={s.h2}>Bank statement</h2>
          {mayPrepare(state) && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => {
                dispatch({ type: "recon-unload", period: p.period });
                toast.show("Statement taken back", () => dispatch(
                  { type: "recon-load", period: p.period,
                    loaded: r.loaded! }));
              }}>Take back the statement</button>
          )}
        </div>
        <p className={s.note}><span className={s.mono}>{r.loaded.file}
        </span>: {formatNumber(r.statement.lines.length, lang)} lines
        found, loaded by {data.employee(r.loaded.by).name.en}.</p>
        <FeedLink />
      </section>
    );
  }
  return (
    <section className={s.card} aria-label="Load bank statement">
      <h2 className={s.h2}>Load bank statement</h2>
      <p className={s.note}>Pick the statement file {payrollBank()} sent. This
        demo has no live bank feed: the files below are demo files, and
        nothing is uploaded.</p>
      <ul className={s.files}>
        {files.map((f) => (
          <li key={f.name}>
            <button type="button" className={s.file}
              aria-pressed={pick === f.name} onClick={() => setPick(f.name)}>
              <span className={s.mono}>{f.name}</span>
              <span className={s.note}>{formatNumber(f.sizeKb, lang)} KB,
                {" "}{formatNumber(f.lines, lang)} lines found</span>
            </button>
          </li>
        ))}
      </ul>
      {!fits && (
        <p className={s.note} role="status">This file is for another
          month. Pick the one for {r.label}.</p>
      )}
      {mayPrepare(state) ? (<>
        <div className={s.acts}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!fits} onClick={() => {
              dispatch({ type: "recon-load", period: p.period,
                loaded: { ...who, file: pick } });
              toast.show("Statement loaded and matched", () => dispatch(
                { type: "recon-unload", period: p.period }));
            }}>Load and match</button>
        </div>
        <ReconRead /></>
      ) : (
        <p className={s.note}>HR loads the statement.</p>
      )}
    </section>
  );
}
