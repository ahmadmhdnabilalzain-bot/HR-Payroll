import { useState } from "react";
import { formatAed } from "@payroll/engine";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { hrefOf } from "../../demo/route";
import type { JobPost } from "../../demo/recruiting-state";
import b from "../../ui/button.module.css";
import { useMaskText } from "../../ui/mask";
import { percent } from "../analytics";
import { candViews, isClosed, postOf, settingOf } from "../log";
import { chainOfReq, defaultPost, reqByKey } from "../reqs";
import { useRec } from "../useRec";
import { EmirCard } from "../../hirecost/EmirCard";
import { PoolSuggest } from "../../talentx/succession/ReqPool";
import { AddCandidate } from "./AddCandidate";
import { Tabs } from "./Tabs";
import s from "../recruiting.module.css";
import { regulatorIn, TheEmployer, theEmployer } from "../../tenant/say";

const lines = (t: string): string[] => t.split("\n").map((x) => x.trim())
  .filter((x) => x !== "");

/**
 * A requisition: the position the budget and the hiring request made,
 * its job post (built from the role profile and the grade, edited and
 * published inside the company by HR), the Emiratisation target, and
 * the pipeline for it. Posting outside it is a seam, not built.
 */
export function ReqPanel(p: { id: string }) {
  const rec = useRec();
  const { data, state, role } = rec;
  const { t } = useLocale();
  const r = reqByKey(data, state, p.id);
  if (r === null) return null;
  const hr = role === "hr";
  const tabs = [
    { id: "position", label: t("swRecruiting.reqColPosition"),
      body: <Position id={p.id} /> },
    { id: "post", label: t("swRecruiting.reqColPost"),
      body: <Post id={p.id} edit={hr} /> },
    ...(hr || role === "gm" ? [{ id: "target",
      label: t("swRecruiting.repEmTitle"), body: <Target id={p.id} /> }] : []),
    ...(hr ? [{ id: "add", label: t("swRecruiting.boardAdd"),
      body: <AddCandidate reqKey={p.id} /> }] : [])];
  return <Tabs label={t("swRecruiting.rqTabsLabel")} tabs={tabs} />;
}

function Position(p: { id: string }) {
  const { data, state, role } = useRec();
  const { lang, t } = useLocale();
  const mask = useMaskText();
  const r = reqByKey(data, state, p.id)!;
  const chain = chainOfReq(data, r);
  const cands = candViews(data, state).filter((c) =>
    c.requisitionId === r.key);
  const open = cands.filter((c) => !isClosed(c));
  const stages = data.recruiting.stageRules.filter((x) =>
    x.stage !== "hired");
  const band = role === "hr" || role === "gm"
    ? data.hiring.band(r.grade) : null;
  const bandText = band === null ? "" : t("swRecruiting.rqBand",
    { min: formatAed(band.min), max: formatAed(band.max) });
  return (
    <div className={s.panel}>
      <dl className={s.facts}>
        <dt>{t("swRecruiting.reqColPosition")}</dt><dd>{t(
          "swRecruiting.rqPositionLine", { title: r.title,
            department: r.departmentText, place: r.place })}</dd>
        <dt>{t("swRecruiting.rqSeats")}</dt><dd>{t(
          "swRecruiting.reqSeatsGrade", { seats: r.headcount,
            grade: r.grade })}{mask(bandText)}</dd>
        <dt>{t("swRecruiting.rqWhy")}</dt><dd>{r.justification}</dd>
        <dt>{t("swRecruiting.rqManager")}</dt><dd>{r.hiringManagerName}</dd>
        <dt>{t("swRecruiting.rqStart")}</dt><dd>{formatDate(r.startIso,
          lang)}</dd>
        <dt>{t("swRecruiting.rqBudget")}</dt><dd>{r.budgetId === null
          ? t("swRecruiting.rqNewSeat") : (role === "hr" || role === "gm")
            ? <a href={hrefOf("people", "hiring", "budget", r.budgetId)}>{t(
              "swRecruiting.rqOpenBudget")}</a>
            : t("swRecruiting.rqBudgeted")}</dd>
        <dt>{t("swRecruiting.rqRequest")}</dt><dd><a href={hrefOf("people",
          "hiring", "requests", r.request.id)}>{r.request.number}</a>{
          r.signedOffIso === null ? t("swRecruiting.rqSignedOff")
            : t("swRecruiting.rqSignedOffOn", { date: formatDate(
              r.signedOffIso, lang) })}</dd>
        <dt>{t("swRecruiting.rqSignedBy")}</dt><dd>{data.signing.chainText(
          chain)}</dd>
      </dl>
      <div className={s.group}>
        <h3 className={s.h3}>{t("swRecruiting.rqPipeline")}</h3>
        <ul className={s.chain}>
          {stages.map((x) => (
            <li key={x.stage}><strong>{x.label}</strong>
              <span>{open.filter((c) => c.stageNow === x.stage).length}
              </span><span className={s.quiet}>{t("swRecruiting.rqStageLine",
                { owner: x.ownerText, days: x.days })}</span></li>
          ))}
        </ul>
        <p><a href={hrefOf("people", "recruiting", "board", r.key)}>{t(
          "swRecruiting.rqOpenBoard")}</a></p>
      </div>
      <PoolSuggest reqKey={r.key} />
    </div>
  );
}

function Target(p: { id: string }) {
  const rec = useRec();
  const { t, lang } = useLocale();
  const { data, state } = rec;
  const r = reqByKey(data, state, p.id)!;
  const em = data.recruiting.emiratisation();
  const bps = settingOf(data, state, "emiratisationTargetBps");
  const [v, setV] = useState(String(bps / 100));
  const now = Math.round(em.uaeNationals * 10000 / em.headcount);
  const after = Math.round((em.uaeNationals + r.headcount) * 10000 /
    (em.headcount + r.headcount));
  const cands = candViews(data, state).filter((c) =>
    c.requisitionId === r.key && !isClosed(c));
  const save = (): void => {
    const n = Math.round(Number(v) * 100);
    if (!(n >= 0 && n <= 10000) || n === bps) return;
    rec.run({ kind: "setting", key: "emiratisationTargetBps", value: n,
      before: bps }, t("swRecruiting.rqTargetSet",
      { share: percent(n) }));
  };
  return (
    <div className={s.panel}>
      <dl className={s.facts}>
        <dt>{t("swRecruiting.rqUaeNow")}</dt><dd>{t("swRecruiting.repEmUae",
          { uae: em.uaeNationals, headcount: em.headcount,
            share: percent(now) })}</dd>
        <dt>{t("swRecruiting.repEmTargetLabel", {
          employer: TheEmployer() })}</dt><dd>{percent(bps)}</dd>
        <dt>{t("swRecruiting.rqIfSeats")}</dt><dd>{percent(after)}</dd>
        <dt>{t("swRecruiting.rqUaeCands")}</dt><dd>{t(
          "swRecruiting.rqUaeInPipeline", { n: cands.filter(
            (c) => c.uaeNational).length, total: cands.length })}</dd>
      </dl>
      <p className={s.note}>{data.recruiting.emiratisationNote}{" "}{t(
        "swRecruiting.rqEmNote", { employer: theEmployer(),
          regulator: regulatorIn(lang) })}</p>
      {rec.role === "hr" && (
        <form className={s.row} onSubmit={(e) => { e.preventDefault();
          save(); }}>
          <label className={s.field}>{t("swRecruiting.rqTargetPct")}
            <input inputMode="decimal" value={v} onChange={(e) =>
              setV(e.target.value.replace(/[^\d.]/g, ""))} /></label>
          <button type="submit" className={`${b.btn} ${b.secondary}`}
            disabled={Math.round(Number(v) * 100) === bps}>{t(
              "swRecruiting.repSaveTarget")}</button>
        </form>
      )}
      <EmirCard r={r} />
    </div>
  );
}

function Post(p: { id: string; edit: boolean }) {
  const rec = useRec();
  const { data, state } = rec;
  const { lang, t } = useLocale();
  const r = reqByKey(data, state, p.id)!;
  const cur = postOf(data, state, r);
  const [draft, setDraft] = useState<JobPost>(cur.post);
  const [open, setOpen] = useState(false);
  const post = cur.post;
  const showBand = p.edit || rec.role === "gm";
  const save = (): void => {
    rec.run({ kind: "post-save", reqKey: r.key, post: draft },
      t("swRecruiting.rqPostSaved"));
    setOpen(false);
  };
  return (
    <div className={s.panel}>
      <p className={s.quiet}>{cur.edited ? t("swRecruiting.rqEditedByHr")
        : t("swRecruiting.rqBuilt")}</p>
      <div className={s.group}>
        <h3 className={s.h3}>{t("swRecruiting.rqPostHead", { title: post.title,
          place: post.place })}</h3>
        <p>{post.summary}</p>
        <h4 className={s.h3}>{t("swRecruiting.rqDuties")}</h4>
        <ul>{post.duties.map((x) => <li key={x}>{x}</li>)}</ul>
        <h4 className={s.h3}>{t("swRecruiting.rqMust")}</h4>
        <ul>{post.mustHave.map((x) => <li key={x}>{x}</li>)}</ul>
        {post.niceToHave.length > 0 && (<>
          <h4 className={s.h3}>{t("swRecruiting.rqNice")}</h4>
          <ul>{post.niceToHave.map((x) => <li key={x}>{x}</li>)}</ul></>)}
        <p className={s.quiet}>{t("swRecruiting.rqGrade", { grade: r.grade })}
          {" "}{post.closing === "" ? "" : t("swRecruiting.rqCloses",
            { date: formatDate(post.closing, lang) })}{" "}{showBand
          ? t("swRecruiting.rqBandHr") : ""}</p>
      </div>
      {cur.published && (
        <p><a href={hrefOf("people", "recruiting", "referrals")}>{t(
          "swRecruiting.rqRefer")}</a></p>
      )}
      {p.edit && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            aria-expanded={open} onClick={() => { setDraft(post);
              setOpen(!open); }}>{open ? t("swRecruiting.rqCloseEditor")
              : t("swRecruiting.rqEditPost")}</button>
          {cur.published ? (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => rec.run({ kind: "post-publish", reqKey: r.key,
                on: false }, t("swRecruiting.rqTakenDown"))}>
              {t("swRecruiting.rqTakeDown")}</button>
          ) : (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => rec.run({ kind: "post-publish", reqKey: r.key,
                on: true }, t("swRecruiting.rqPublishedToast",
                { employer: theEmployer() }))}>{t(
                "swRecruiting.rqPublish", { employer: theEmployer() })}
            </button>
          )}
          <button type="button" className={`${b.btn} ${b.quiet}`} disabled
            aria-describedby="seam">{t("swRecruiting.rqPostOutside",
            { employer: theEmployer() })}</button>
        </div>
      )}
      <p id="seam" className={s.quiet}>{cur.published
        ? cur.publishedOn === null ? t("swRecruiting.rqSeamPub",
          { employer: theEmployer() }) : t("swRecruiting.rqSeamPubOn",
          { employer: theEmployer(), date: formatDate(cur.publishedOn,
            lang) }) : t("swRecruiting.rqSeamNot",
          { employer: theEmployer() })}</p>
      {p.edit && open && (
        <form className={s.group} onSubmit={(e) => { e.preventDefault();
          save(); }}>
          <label className={s.field}>{t("swRecruiting.rqTitle")}
            <input value={draft.title} onChange={(e) => setDraft({
              ...draft, title: e.target.value })} /></label>
          <label className={s.field}>{t("swRecruiting.rqAbout")}
            <textarea value={draft.summary} onChange={(e) => setDraft({
              ...draft, summary: e.target.value })} /></label>
          <label className={s.field}>{t("swRecruiting.rqDutiesLines")}
            <textarea value={draft.duties.join("\n")} onChange={(e) =>
              setDraft({ ...draft, duties: lines(e.target.value) })} />
          </label>
          <label className={s.field}>{t("swRecruiting.rqMustLines")}
            <textarea value={draft.mustHave.join("\n")} onChange={(e) =>
              setDraft({ ...draft, mustHave: lines(e.target.value) })} />
          </label>
          <label className={s.field}>{t("swRecruiting.rqNiceLines")}
            <textarea value={draft.niceToHave.join("\n")} onChange={(e) =>
              setDraft({ ...draft, niceToHave: lines(e.target.value) })} />
          </label>
          <label className={s.field}>{t("swRecruiting.rqClosingDate")}
            <input type="date" value={draft.closing} onChange={(e) =>
              setDraft({ ...draft, closing: e.target.value })} /></label>
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={draft.title.trim() === "" ||
                draft.duties.length === 0}>{t(
                "swRecruiting.rqSavePost")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setDraft(defaultPost(data, r, state))}>{t(
                "swRecruiting.rqAgain")}</button>
          </div>
        </form>
      )}
    </div>
  );
}
