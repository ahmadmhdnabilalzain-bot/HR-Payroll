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
import { AddCandidate } from "./AddCandidate";
import { Tabs } from "./Tabs";
import s from "../recruiting.module.css";
import { TheEmployer, theEmployer } from "../../tenant/say";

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
  const r = reqByKey(data, state, p.id);
  if (r === null) return null;
  const hr = role === "hr";
  const tabs = [
    { id: "position", label: "Position", body: <Position id={p.id} /> },
    { id: "post", label: "Job post", body: <Post id={p.id} edit={hr} /> },
    ...(hr || role === "gm" ? [{ id: "target",
      label: "Emiratisation", body: <Target id={p.id} /> }] : []),
    ...(hr ? [{ id: "add", label: "Add a candidate",
      body: <AddCandidate reqKey={p.id} /> }] : [])];
  return <Tabs label="Requisition" tabs={tabs} />;
}

function Position(p: { id: string }) {
  const { data, state, role } = useRec();
  const { lang } = useLocale();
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
  const bandText = band === null ? "" : ` (basic band ${formatAed(
    band.min)} to ${formatAed(band.max)})`;
  return (
    <div className={s.panel}>
      <dl className={s.facts}>
        <dt>Position</dt><dd>{r.title}, {r.departmentText}, {r.place}
        </dd>
        <dt>Seats</dt><dd>{r.headcount}, grade {r.grade}{mask(bandText)}
        </dd>
        <dt>Why</dt><dd>{r.justification}</dd>
        <dt>Hiring manager</dt><dd>{r.hiringManagerName}</dd>
        <dt>Start</dt><dd>{formatDate(r.startIso, lang)}</dd>
        <dt>Budget</dt><dd>{r.budgetId === null ? "A new seat the General " +
          "manager signed off" : (role === "hr" || role === "gm") ?
          <a href={hrefOf("people", "hiring", "budget", r.budgetId)}>
            Open the budget position</a> : "A budgeted position"}</dd>
        <dt>Request</dt><dd><a href={hrefOf("people", "hiring",
          "requests", r.request.id)}>{r.request.number}</a>, signed off
          {r.signedOffIso === null ? "" : ` on ${formatDate(
            r.signedOffIso, lang)}`}</dd>
        <dt>Signed by</dt><dd>{data.signing.chainText(chain)}</dd>
      </dl>
      <div className={s.group}>
        <h3 className={s.h3}>Pipeline</h3>
        <ul className={s.chain}>
          {stages.map((x) => (
            <li key={x.stage}><strong>{x.label}</strong>
              <span>{open.filter((c) => c.stageNow === x.stage).length}
              </span><span className={s.quiet}>{x.ownerText}, target {
                x.days} days</span></li>
          ))}
        </ul>
        <p><a href={hrefOf("people", "recruiting", "board", r.key)}>Open
          the pipeline board for this position</a></p>
      </div>
    </div>
  );
}

function Target(p: { id: string }) {
  const rec = useRec();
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
      before: bps }, `The Emiratisation target is now ${percent(n)}.`);
  };
  return (
    <div className={s.panel}>
      <dl className={s.facts}>
        <dt>UAE nationals now</dt><dd>{em.uaeNationals} of {em.headcount}
          , {percent(now)}</dd>
        <dt>{TheEmployer()}'s target</dt><dd>{percent(bps)}</dd>
        <dt>If these seats go to UAE nationals</dt><dd>{percent(after)}
          </dd>
        <dt>UAE national candidates for this seat</dt><dd>{cands.filter(
          (c) => c.uaeNational).length} of {cands.length} in the pipeline
        </dd>
      </dl>
      <p className={s.note}>{data.recruiting.emiratisationNote} Where a
        hire is a UAE national {theEmployer()} keeps their nationality,
        labour ministry and pension registration, and whether the post is
        a key position, for its report to the central bank.</p>
      {rec.role === "hr" && (
        <form className={s.row} onSubmit={(e) => { e.preventDefault();
          save(); }}>
          <label className={s.field}>Target, percent of headcount
            <input inputMode="decimal" value={v} onChange={(e) =>
              setV(e.target.value.replace(/[^\d.]/g, ""))} /></label>
          <button type="submit" className={`${b.btn} ${b.secondary}`}
            disabled={Math.round(Number(v) * 100) === bps}>Save the
            target</button>
        </form>
      )}
      <EmirCard r={r} />
    </div>
  );
}

function Post(p: { id: string; edit: boolean }) {
  const rec = useRec();
  const { data, state } = rec;
  const { lang } = useLocale();
  const r = reqByKey(data, state, p.id)!;
  const cur = postOf(data, state, r);
  const [draft, setDraft] = useState<JobPost>(cur.post);
  const [open, setOpen] = useState(false);
  const post = cur.post;
  const showBand = p.edit || rec.role === "gm";
  const save = (): void => {
    rec.run({ kind: "post-save", reqKey: r.key, post: draft },
      "Job post saved.");
    setOpen(false);
  };
  return (
    <div className={s.panel}>
      <p className={s.quiet}>{cur.edited ? "Edited by HR." : "Built " +
        "from the role profile and the grade; HR edits it before it goes " +
        "out."}</p>
      <div className={s.group}>
        <h3 className={s.h3}>{post.title}, {post.place}</h3>
        <p>{post.summary}</p>
        <h4 className={s.h3}>What you will do</h4>
        <ul>{post.duties.map((x) => <li key={x}>{x}</li>)}</ul>
        <h4 className={s.h3}>What you need</h4>
        <ul>{post.mustHave.map((x) => <li key={x}>{x}</li>)}</ul>
        {post.niceToHave.length > 0 && (<>
          <h4 className={s.h3}>It helps if you</h4>
          <ul>{post.niceToHave.map((x) => <li key={x}>{x}</li>)}</ul></>)}
        <p className={s.quiet}>Grade {r.grade}. {post.closing === "" ? ""
          : `Closes ${formatDate(post.closing, lang)}.`} {showBand
          ? "The pay band is for HR and is not in the post." : ""}</p>
      </div>
      {cur.published && (
        <p><a href={hrefOf("people", "recruiting", "referrals")}>Know
          someone for this position? Refer them to HR</a></p>
      )}
      {p.edit && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            aria-expanded={open} onClick={() => { setDraft(post);
              setOpen(!open); }}>{open ? "Close the editor"
              : "Edit the post"}</button>
          {cur.published ? (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => rec.run({ kind: "post-publish", reqKey: r.key,
                on: false }, "Taken down from the internal board.")}>
              Take it down</button>
          ) : (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => rec.run({ kind: "post-publish", reqKey: r.key,
                on: true }, `Published inside ${theEmployer()}. Nothing was ` +
                "posted outside.")}>Publish inside {theEmployer()}</button>
          )}
          <button type="button" className={`${b.btn} ${b.quiet}`} disabled
            aria-describedby="seam">Post outside {theEmployer()}</button>
        </div>
      )}
      <p id="seam" className={s.quiet}>{cur.published
        ? `Published inside ${theEmployer()}${cur.publishedOn === null ? ""
          : ` on ${formatDate(cur.publishedOn, lang)}`}. ` : "Not " +
          "published. "}{`Posting outside ${theEmployer()} (a job board or ` +
        `${theEmployer()}'s website) is not connected: it needs a job ` +
        "board account and a person to confirm the wording."}</p>
      {p.edit && open && (
        <form className={s.group} onSubmit={(e) => { e.preventDefault();
          save(); }}>
          <label className={s.field}>Title
            <input value={draft.title} onChange={(e) => setDraft({
              ...draft, title: e.target.value })} /></label>
          <label className={s.field}>About the role
            <textarea value={draft.summary} onChange={(e) => setDraft({
              ...draft, summary: e.target.value })} /></label>
          <label className={s.field}>What you will do (one per line)
            <textarea value={draft.duties.join("\n")} onChange={(e) =>
              setDraft({ ...draft, duties: lines(e.target.value) })} />
          </label>
          <label className={s.field}>What you need (one per line)
            <textarea value={draft.mustHave.join("\n")} onChange={(e) =>
              setDraft({ ...draft, mustHave: lines(e.target.value) })} />
          </label>
          <label className={s.field}>It helps if you (one per line)
            <textarea value={draft.niceToHave.join("\n")} onChange={(e) =>
              setDraft({ ...draft, niceToHave: lines(e.target.value) })} />
          </label>
          <label className={s.field}>Closing date
            <input type="date" value={draft.closing} onChange={(e) =>
              setDraft({ ...draft, closing: e.target.value })} /></label>
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={draft.title.trim() === "" ||
                draft.duties.length === 0}>Save the post</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setDraft(defaultPost(data, r, state))}>Start again
              from the role profile</button>
          </div>
        </form>
      )}
    </div>
  );
}
