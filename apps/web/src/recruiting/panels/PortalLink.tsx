import { useState } from "react";
import { personFor } from "../../demo/time-off";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { demoConnector } from "../../candidateportal/connector";
import { mayIssueCandLink } from "../../candidateportal/rights";
import { rightsFor } from "../access";
import { newCandToken } from "../../candidateportal/token";
import type { CandStatus, CandInterview } from "../../candidateportal/model";
import { CAND_STATUS_KEY, useCandWords } from "../../candidateportal/words";
import { digestOf } from "../../lib/secrets";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { intViews, type CandView } from "../log";
import s from "./PortalLink.module.css";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The stage a portal status starts from. Rejected and withdrawn have
 * no portal view. */
const PORTAL: Partial<Record<CandView["stageNow"], CandStatus>> = {
  applied: "applied", screening: "in-review", interview: "interviewing",
  offer: "offer-made", hired: "hired",
};

/**
 * "Candidate portal link" on a candidate's record. HR only (see
 * candidateportal/rights.ts), and only while the candidate portal is on.
 * The token is shown once, in this component's state; the store keeps
 * its hash only.
 */
export function PortalLink({ c }: { c: CandView }) {
  const w = useCandWords();
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const [expiry, setExpiry] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const [paper, setPaper] = useState("");
  const asOf = data.people.asOf;
  if (!mayIssueCandLink(state, rightsFor(data, state, c))) return null;
  const by = personFor(data, state.role);
  const ro = state.readOnly;
  // A stopped or expired link is no longer live: HR may issue a new one.
  const live = state.candLinks.find((l) => l.candId === c.id
    && !l.stopped && l.expiresOn >= asOf) ?? null;
  const status = PORTAL[c.stageNow];
  const interviews = (): CandInterview[] => intViews(data, state)
    .filter((i) => i.candidateId === c.id && i.status === "booked")
    .map((i) => ({ id: i.id, date: i.iso, time: i.time, status: "booked",
      joinLink: demoConnector.joinLink(i.id) }));
  const create = (): void => {
    if (status === undefined) return;
    if (!DATE.test(expiry) || expiry < asOf) { setErr("hrBadDate"); return; }
    setErr(null);
    const token = newCandToken();
    dispatch({ type: "cand-link", candId: c.id, name: c.name, by, on: asOf,
      expiresOn: expiry, tokenHash: digestOf(token), status,
      interviews: interviews(), messages: demoConnector.seedMessages(
        asOf, lang) });
    setShown(token);
    setExpiry("");
  };
  const askPaper = (): void => {
    const label = paper.trim();
    if (live === null || label === "") return;
    dispatch({ type: "cand-ask", id: live.id, label, by, on: asOf });
    setPaper("");
  };
  return (
    <Card as="section" container pad="md" ariaLabel={w("hrTitle")}>
      <SectionHeader level={3} title={w("hrTitle")} />
      <p className={s.lede}>{w("hrLede")}</p>
      {live === null ? (
        status === undefined ? <p className={s.quiet}>{w("hrNoView")}</p> : (
          <div className={s.row}>
            <label className={s.field}>{w("hrExpiry")}
              <input value={expiry} onChange={(e) => setExpiry(e.target.value)}
                /></label>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={ro || expiry === ""} onClick={create}>{w(
                "hrCreate")}</button>
            {err !== null && <span className={s.error}>{w("hrBadDate")}
            </span>}
          </div>
        )
      ) : (
        <div className={s.panel}>
          <p className={s.body}>{w("hrLive", { date: live.expiresOn, status: w(
            CAND_STATUS_KEY[live.record.status]) })}</p>
          {shown !== null && <p className={s.quiet}>{w("hrShown", {
            path: `#/candidate/${shown}` })}</p>}
          <p className={s.quiet}>{w("hrWaiting", { count:
            live.record.requests.filter((r) => r.fileName === null)
              .length })}</p>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={ro} onClick={() => dispatch({ type: "cand-sync",
                id: live.id, by, on: asOf, status: status ?? live.record
                  .status, interviews: interviews() })}>{w("hrSync")}</button>
            <button type="button" className={`${b.btn} ${b.danger}`}
              disabled={ro} onClick={() => {
                dispatch({ type: "cand-stop", id: live.id, by, on: asOf });
                setShown(null);
              }}>{w("hrStop")}</button>
          </div>
          <div className={s.row}>
            <label className={s.field}>{w("hrPaperLabel")}
              <input value={paper} onChange={(e) => setPaper(e.target.value)}
                /></label>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={ro || paper.trim() === ""} onClick={askPaper}>{w(
                "hrAsk")}</button>
          </div>
        </div>
      )}
    </Card>
  );
}
