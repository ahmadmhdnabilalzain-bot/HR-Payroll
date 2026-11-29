import { useState } from "react";
import { fils, formatAed } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { hrefOf } from "../demo/route";
import { itemHref } from "../item/href";
import b from "../ui/button.module.css";
import { useMaskText } from "../ui/mask";
import { PageHead } from "../ui/templates";
import { candViews, nameOf, postOf } from "./log";
import { hubHref } from "./nav";
import { Scroll } from "./Scroll";
import { reqViews } from "./reqs";
import { useRec } from "./useRec";
import s from "./recruiting.module.css";
import { theEmployer } from "../tenant/say";

/**
 * The talent pool: people who asked to be kept, with the consent and
 * the keep-until date. Matching a person to an open position is a
 * suggestion with its basis (same role); a person decides, and the
 * button only adds them to that pipeline.
 */
export function Pool() {
  const rec = useRec();
  const { data, state } = rec;
  const { lang } = useLocale();
  const pool = candViews(data, state).filter((c) => c.poolNow);
  const open = reqViews(data, state).filter((r) => r.status === "open");
  return (
    <section className={s.page} aria-labelledby="pool-h">
      <PageHead id="pool-h" title="Talent pool"
        lede="People who agreed to be kept for later roles. Each has a
          consent line and a keep-until date; remove anyone who asks."
        back={{ label: "Recruiting", href: hubHref() }} />
      {pool.length === 0 ? <p className={s.quiet}>Nobody is in the pool.
        Add someone from their Data and consent tab, with their agreement.
      </p> : (
        <Scroll label="Talent pool table">
          <table className={s.table}>
            <caption className="visually-hidden">Talent pool</caption>
            <thead><tr><th scope="col">Person</th><th scope="col">Last
              role</th><th scope="col">Kept until</th><th scope="col">
              Could fit (same role)</th></tr></thead>
            <tbody>
              {pool.map((c) => {
                const last = reqViews(data, state).find((r) =>
                  r.key === c.requisitionId);
                const fit = open.filter((r) => last !== undefined &&
                  r.jobKey === last.jobKey && r.key !== last.key &&
                  !candViews(data, state).some((x) => x.name === c.name &&
                    x.requisitionId === r.key));
                return (
                  <tr key={c.id}>
                    <th scope="row"><a href={itemHref("rec-candidate",
                      c.id)}>{c.name}</a></th>
                    <td>{last?.title ?? ""}</td>
                    <td>{formatDate(c.keepUntilIso, lang)}</td>
                    <td>{fit.length === 0 ? <span className={s.quiet}>
                      No open position with the same role.</span>
                      : fit.map((r) => (
                        <button key={r.key} type="button" className={
                          `${b.btn} ${b.secondary}`} onClick={() =>
                          rec.run({ kind: "cand-add", reqKey: r.key,
                            name: c.name, nationality: c.nationality,
                            email: c.email, phone: c.phone,
                            source: "Talent pool", cvFile: c.cvFile,
                            expectation: c.expectation, note: "From " +
                            "the talent pool.", referrerId: null },
                          `${c.name} added to ${r.title}.`)}>
                          Add to {r.title}, {r.departmentText}</button>))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Scroll>
      )}
      <p className={s.quiet}>The match is by role only: the same job. It is
        a suggestion for a person to act on, not a ranking.</p>
    </section>
  );
}

const STAGE_WORD: Record<string, string> = { applied: "Received",
  screening: "Being reviewed", interview: "In interviews", offer: "Offer",
  hired: "Joined", rejected: "Not taken forward", withdrawn: "Closed" };

/** Refer a candidate; follow your own referrals. Bonus: a proposal. */
export function Referrals() {
  const rec = useRec();
  const { data, state, role } = rec;
  const { lang } = useLocale();
  const mask = useMaskText();
  const me = personFor(data, role);
  const vacancies = reqViews(data, state).filter((r) =>
    r.status === "open" && postOf(data, state, r).published);
  const [name, setName] = useState("");
  const [req, setReq] = useState(vacancies[0]?.key ?? "");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const all = candViews(data, state).filter((c) => c.referrerId !== null);
  const mine = all.filter((c) => c.referrerId === me);
  const shown = role === "hr" || role === "gm" ? all : mine;
  const ok = name.trim().length > 1 && req !== "";
  const send = (): void => {
    if (!ok) return;
    rec.run({ kind: "cand-add", reqKey: req, name: name.trim(),
      nationality: "OT", email: email.trim(), phone: "", source:
      "Referral", cvFile: "", expectation: fils(0n), note: note.trim(),
      referrerId: me }, `Thank you. ${name.trim()} is with HR.`);
    setName(""); setEmail(""); setNote("");
  };
  return (
    <section className={s.page} aria-labelledby="ref-h">
      <PageHead id="ref-h" title="Refer a candidate"
        lede="Know someone who fits an open position? Tell HR who. They
          see your name as the referrer."
        back={role === "employee" ? undefined
          : { label: "Recruiting", href: hubHref() }} />
      {vacancies.length === 0 ? <p className={s.quiet}>No position is
        published inside {theEmployer()} right now.</p> : (
        <form className={s.group} onSubmit={(e) => { e.preventDefault();
          send(); }} aria-labelledby="ref-f">
          <h2 id="ref-f" className={s.h3}>Refer someone</h2>
          <div className={s.grid2}>
            <label className={s.field}>Position
              <select value={req} onChange={(e) => setReq(e.target.value)}>
                {vacancies.map((r) => <option key={r.key} value={r.key}>
                  {r.title}, {r.departmentText}</option>)}
              </select></label>
            <label className={s.field}>Their name
              <input value={name} onChange={(e) => setName(
                e.target.value)} autoComplete="off" /></label>
            <label className={s.field}>Their email, if they agreed to
              share it
              <input type="email" value={email} onChange={(e) => setEmail(
                e.target.value)} autoComplete="off" /></label>
          </div>
          <label className={s.field}>Why they fit
            <textarea value={note} onChange={(e) => setNote(
              e.target.value)} /></label>
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={!ok}>Send to HR</button>
          </div>
        </form>
      )}
      <div className={s.group}>
        <h2 className={s.h3}>{role === "hr" || role === "gm"
          ? "All referrals" : "Your referrals"}</h2>
        {shown.length === 0 ? <p className={s.quiet}>None yet.</p> : (
          <Scroll label="Referrals table">
            <table className={s.table}>
              <caption className="visually-hidden">Referrals</caption>
              <thead><tr><th scope="col">Person</th>
                <th scope="col">Referred by</th><th scope="col">Where it
                stands</th><th scope="col">Date</th></tr></thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c.id}><th scope="row">{role === "hr" || role ===
                    "gm" ? <a href={itemHref("rec-candidate", c.id)}>
                    {c.name}</a> : c.name}</th>
                  <td>{nameOf(data, c.referrerId ?? "")}</td>
                  <td>{STAGE_WORD[c.stageNow] ?? c.stageNow}</td>
                  <td>{formatDate(c.appliedIso, lang)}</td></tr>))}
              </tbody>
            </table>
          </Scroll>
        )}
      </div>
      <p className={s.note}>{mask(`Bonus, as proposed: ${formatAed(
        data.recruiting.referral.bonus(5))} for grade 5 and below, ${
        formatAed(data.recruiting.referral.bonus(6))} above, payable ` +
        `${data.recruiting.referral.payableAfterDays} days after the hire ` +
        "joins.")} This is a proposal only: nothing is added to pay, and
        the owner and counsel settle the rule.{" "}
        {(role === "hr" || role === "gm") && (
          <a href={hrefOf("people", "moves", "referrals")}>Open the
            referral ledger</a>)}</p>
    </section>
  );
}
