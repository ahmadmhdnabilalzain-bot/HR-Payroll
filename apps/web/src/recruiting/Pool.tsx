import { useState } from "react";
import { fils, formatAed } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { hrefOf } from "../demo/route";
import { itemHref } from "../item/href";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useMaskText } from "../ui/mask";
import { PageHead } from "../ui/templates";
import { candViews, nameOf, postOf } from "./log";
import { hubHref } from "./nav";
import { Scroll } from "./Scroll";
import { reqViews } from "./reqs";
import { useRec } from "./useRec";
import s from "./recruiting.module.css";
import k from "./Pool.module.css";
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
  const { lang, t } = useLocale();
  const pool = candViews(data, state).filter((c) => c.poolNow);
  const open = reqViews(data, state).filter((r) => r.status === "open");
  return (
    <section className={s.page} aria-labelledby="pool-h">
      <PageHead id="pool-h" title={t("swRecruiting.poolTitle")}
        lede={t("swRecruiting.poolLede")}
        back={{ label: t("swRecruiting.listBack"), href: hubHref() }} />
      {/* Unnamed: the page's own section is the "Pool" landmark. */}
      <Card as="section" pad="md" container
        informational={pool.length === 0}>
        <SectionHeader level={2} title={t("swRecruiting.poolTitle")} />
        {pool.length === 0 ? <p className={s.quiet}>{t(
          "swRecruiting.poolEmpty")}</p> : (
          <Scroll label={t("swRecruiting.poolTableLabel")}>
            <table className={k.table}>
              <caption className="visually-hidden">{t(
                "swRecruiting.poolTitle")}</caption>
              <thead><tr><th scope="col">{t(
                "swRecruiting.poolColPerson")}
              </th><th scope="col">{t("swRecruiting.poolColLastRole")}</th>
              <th scope="col">{t("swRecruiting.poolColKept")}</th>
              <th scope="col">{t("swRecruiting.poolColFit")}</th></tr>
              </thead>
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
                        {t("swRecruiting.poolNoMatch")}</span>
                        : fit.map((r) => (
                          <button key={r.key} type="button" className={
                            `${b.btn} ${b.secondary}`} onClick={() =>
                            rec.run({ kind: "cand-add", reqKey: r.key,
                              name: c.name, nationality: c.nationality,
                              email: c.email, phone: c.phone,
                              source: "Talent pool", cvFile: c.cvFile,
                              expectation: c.expectation, note: "From " +
                              "the talent pool.", referrerId: null },
                            t("swRecruiting.poolAdded", { name: c.name,
                              title: r.title }))}>
                            {t("swRecruiting.poolAddTo", { title: r.title,
                              department: r.departmentText })}</button>))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Scroll>
        )}
      </Card>
      <p className={s.quiet}>{t("swRecruiting.poolMatchNote")}</p>
    </section>
  );
}

const STAGE_WORD: Record<string, MessageKey> = {
  applied: "swRecruiting.refStageApplied",
  screening: "swRecruiting.refStageScreening",
  interview: "swRecruiting.refStageInterview",
  offer: "swRecruiting.refStageOffer", hired: "swRecruiting.refStageHired",
  rejected: "swRecruiting.refStageRejected",
  withdrawn: "swRecruiting.refStageWithdrawn" };

/** Refer a candidate; follow your own referrals. Bonus: a proposal. */
export function Referrals() {
  const rec = useRec();
  const { data, state, role } = rec;
  const { lang, t } = useLocale();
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
      referrerId: me }, t("swRecruiting.refThanks", { name: name.trim() }));
    setName(""); setEmail(""); setNote("");
  };
  return (
    <section className={s.page} aria-labelledby="ref-h">
      <PageHead id="ref-h" title={t("swRecruiting.refTitle")}
        lede={t("swRecruiting.refLede")}
        back={role === "employee" ? undefined
          : { label: t("swRecruiting.listBack"), href: hubHref() }} />
      {vacancies.length === 0 ? <p className={s.quiet}>{t(
        "swRecruiting.refNoPosition", { employer: theEmployer() })}</p> : (
        // The form below is the named landmark; the card is not.
        <Card as="section" pad="md" container>
          <SectionHeader id="ref-f" title={t("swRecruiting.refSomeone")} />
          <form className={k.form} onSubmit={(e) => { e.preventDefault();
            send(); }} aria-labelledby="ref-f">
            <div className={k.grid}>
              <label className={k.field}>{t("swRecruiting.refPosition")}
                <select value={req} onChange={(e) => setReq(e.target.value)}>
                  {vacancies.map((r) => <option key={r.key} value={r.key}>
                    {r.title}, {r.departmentText}</option>)}
                </select></label>
              <label className={k.field}>{t("swRecruiting.refName")}
                <input value={name} onChange={(e) => setName(
                  e.target.value)} autoComplete="off" /></label>
              <label className={k.field}>{t("swRecruiting.refEmail")}
                <input type="email" value={email} onChange={(e) => setEmail(
                  e.target.value)} autoComplete="off" /></label>
            </div>
            <label className={k.field}>{t("swRecruiting.refWhyFit")}
              <textarea value={note} onChange={(e) => setNote(
                e.target.value)} /></label>
            <div className={k.actions}>
              <button type="submit" className={`${b.btn} ${b.primary}`}
                disabled={!ok}>{t("swRecruiting.refSend")}</button>
            </div>
          </form>
        </Card>
      )}
      <Card as="section" labelledBy="ref-list" pad="md" container
        informational={shown.length === 0}>
        <SectionHeader id="ref-list" title={role === "hr" || role === "gm"
          ? t("swRecruiting.refAll") : t("swRecruiting.refYours")} />
        {shown.length === 0 ? <p className={s.quiet}>{t(
          "swRecruiting.refNone")}</p> : (
          <Scroll label={t("swRecruiting.refTableLabel")}>
            <table className={k.table}>
              <caption className="visually-hidden">{t(
                "swRecruiting.refCaption")}</caption>
              <thead><tr><th scope="col">{t("swRecruiting.refColPerson")}
              </th><th scope="col">{t("swRecruiting.refColBy")}</th>
                <th scope="col">{t("swRecruiting.refColStands")}</th>
                <th scope="col">{t("swRecruiting.refColDate")}</th></tr>
              </thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c.id}><th scope="row">{role === "hr" || role ===
                    "gm" ? <a href={itemHref("rec-candidate", c.id)}>
                    {c.name}</a> : c.name}</th>
                  <td>{nameOf(data, c.referrerId ?? "")}</td>
                  <td>{STAGE_WORD[c.stageNow] === undefined ? c.stageNow
                    : t(STAGE_WORD[c.stageNow]!)}</td>
                  <td>{formatDate(c.appliedIso, lang)}</td></tr>))}
              </tbody>
            </table>
          </Scroll>
        )}
      </Card>
      <p className={s.note}>{mask(t("swRecruiting.refBonus", {
        low: formatAed(data.recruiting.referral.bonus(5)),
        high: formatAed(data.recruiting.referral.bonus(6)),
        days: data.recruiting.referral.payableAfterDays }))}
        {" "}{t("swRecruiting.refProposal")}{" "}
        {(role === "hr" || role === "gm") && (
          <a href={hrefOf("people", "moves", "referrals")}>{t(
            "swRecruiting.refLedger")}</a>)}</p>
    </section>
  );
}
