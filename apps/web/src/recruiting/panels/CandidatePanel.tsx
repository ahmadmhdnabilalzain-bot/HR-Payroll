import { useState } from "react";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { candScore, FORWARD, STAGE_LABEL, stageAge } from "../cand";
import { candViews, intViews, nameOf, type CandView } from "../log";
import { rightsFor, type Rights } from "../access";
import { bandCheck } from "../offers";
import { reqByKey } from "../reqs";
import type { Slot } from "../slots";
import { draftMessage } from "../words";
import { useRec } from "../useRec";
import { CandRetention } from "../../hirecost/CandRetention";
import { CandidateDecision } from "./CandidateDecision";
import { CandidateOffer } from "./CandidateOffer";
import { Scheduler } from "./Scheduler";
import { Tabs } from "./Tabs";
import s from "../recruiting.module.css";
import { theEmployer } from "../../tenant/say";

/**
 * A candidate on the item page: profile, interviews and scores,
 * decision and messages, offer, and data. What shows depends on the
 * viewer (access.ts): a hiring manager or an interviewer sees no
 * nationality, no pay expectation and no contact details.
 */
export function CandidatePanel(p: { id: string }) {
  const rec = useRec();
  const { data, state } = rec;
  const c = candViews(data, state).find((x) => x.id === p.id);
  if (c === undefined) {
    return <p className={s.quiet}>This candidate's data has been removed.
    </p>;
  }
  const rights = rightsFor(data, state, c);
  if (!rights.open) {
    return <p className={s.warn}>This candidate is not yours to open.</p>;
  }
  const tabs = [
    { id: "profile", label: "Profile", body: <Profile c={c}
      rights={rights} /> },
    { id: "interviews", label: "Interviews and scores",
      body: <Interviews c={c} rights={rights} /> },
    ...(rights.edit ? [{ id: "decision", label: "Decision and messages",
      body: <CandidateDecision c={c} /> }] : []),
    ...(rights.offers ? [{ id: "offer", label: "Offer",
      body: <CandidateOffer c={c} rights={rights} /> }] : []),
    ...(rights.edit ? [{ id: "data", label: "Data and consent",
      body: <DataTab c={c} /> }] : [])];
  return <Tabs label="Candidate" tabs={tabs} />;
}

function Profile(p: { c: CandView; rights: Rights }) {
  const rec = useRec();
  const { data, state } = rec;
  const { lang } = useLocale();
  const { c, rights } = p;
  const [note, setNote] = useState("");
  const [doc, setDoc] = useState("");
  const req = reqByKey(data, state, c.requisitionId);
  const age = stageAge(data, c);
  const hm = rights.why === "Hiring manager";
  const band = req === null ? null : bandCheck(data, req.grade,
    c.expectation);
  const next = FORWARD[c.stageNow];
  const move = (to: "screening" | "interview" | "withdrawn"): void => {
    const key = `stage:${c.id}`;
    rec.run({ kind: "stage", candId: c.id, from: c.stageNow, to,
      reason: to === "withdrawn" ? "The candidate withdrew"
        : "Moved on by the recruiter",
      couple: { key, set: { value: to, from: c.stageNow, by: rec.me,
        role: rec.role, on: rec.on }, before: state.moveSteps[key] ??
        null } }, `${c.name}: ${STAGE_LABEL[to]}.`);
  };
  return (
    <div className={s.panel}>
      <dl className={s.facts}>
        <dt>Role</dt><dd>{req === null ? c.requisitionId
          : <a href={itemHref("rec-requisition", req.key)}>{req.title},
            grade {req.grade}</a>}</dd>
        <dt>Stage</dt><dd>{STAGE_LABEL[c.stageNow]}{age.owner === "" ? ""
          : `, with ${age.owner}`}. {age.days} day{age.days === 1 ? ""
          : "s"} in this stage{age.target > 0 ? ` (target ${age.target})`
          : ""}.{age.late && <span className={s.late}> Late.</span>}</dd>
        <dt>Applied</dt><dd>{formatDate(c.appliedIso, lang)}, through{" "}
          {c.source.toLowerCase()}{rights.contact && c.referrerId !== null
          ? ` (referred by ${nameOf(data, c.referrerId)})` : ""}</dd>
        <dt>CV</dt><dd>{c.cvFile === "" ? "None attached" : c.cvFile}
          <span className={s.quiet}> (a file name only; the demo stores
            no files)</span></dd>
        <dt>Documents</dt><dd>{[...c.documents, ...c.extraDocs].join(", ")
          || "None"}</dd>
        {rights.contact && (<><dt>Contact</dt><dd>{c.email}, {c.phone}</dd>
        </>)}
        {rights.nationality && (<><dt>Nationality</dt><dd>
          {c.nationality}{c.uaeNational ? ", UAE national" : ""}
          <span className={s.quiet}> (held for {theEmployer()}'s Emiratisation
            reporting; only HR and the General manager see it)</span>
        </dd></>)}
        {rights.expectation && (<><dt>Pay asked</dt><dd>
          {c.expectation === 0n ? "Not given" : <><Money
            value={c.expectation} size="sm" /> a month, basic</>}
          {band !== null && !band.ok && (
            <span className={s.late}> Outside the grade band.</span>)}
        </dd></>)}
      </dl>
      {c.note !== "" && rights.contact && <p>{c.note}</p>}
      {rights.edit && (c.stageNow === "applied" ||
        c.stageNow === "screening" || c.stageNow === "interview") && (
        <div className={s.row}>
          {next !== undefined && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => move(next as "screening" | "interview")}>
              Move to {STAGE_LABEL[next]}</button>)}
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => move("withdrawn")}>Record that they withdrew
          </button>
        </div>
      )}
      <div className={s.group}>
        <h3 className={s.h3}>Notes</h3>
        {c.notes.length === 0 ? <p className={s.quiet}>No notes yet.</p>
          : <ul className={s.chain}>{c.notes.map((n) => (
            <li key={n.seq}><span>{n.text}</span><span className={s.quiet}>
              {nameOf(data, n.by)}, {formatDate(n.on, lang)}</span></li>
          ))}</ul>}
        {(rights.edit || hm) && (
          <form className={s.row} onSubmit={(e) => { e.preventDefault();
            if (note.trim() === "") return;
            rec.run({ kind: "cand-note", candId: c.id, text: note.trim() },
              "Note saved."); setNote(""); }}>
            <label className={s.field}>Add a note
              <input value={note} onChange={(e) => setNote(e.target.value)}
              /></label>
            <button type="submit" className={`${b.btn} ${b.secondary}`}
              disabled={note.trim() === ""}>Save the note</button>
          </form>
        )}
      </div>
      {rights.edit && (
        <form className={s.row} onSubmit={(e) => { e.preventDefault();
          if (doc.trim() === "") return;
          rec.run({ kind: "cand-doc", candId: c.id, file: doc.trim() },
            "Document name added."); setDoc(""); }}>
          <label className={s.field}>Attach a document by name
            <input value={doc} placeholder="Degree certificate.pdf"
              onChange={(e) => setDoc(e.target.value)} /></label>
          <button type="submit" className={`${b.btn} ${b.secondary}`}
            disabled={doc.trim() === ""}>Attach</button>
        </form>
      )}
    </div>
  );
}

function Interviews(p: { c: CandView; rights: Rights }) {
  const rec = useRec();
  const { data, state } = rec;
  const { lang } = useLocale();
  const { c, rights } = p;
  const ivs = intViews(data, state).filter((i) => i.candidateId === c.id);
  const req = reqByKey(data, state, c.requisitionId);
  const sees = rights.edit || rights.why !== "Interviewer";
  const score = sees ? candScore(data, state, c) : null;
  return (
    <div className={s.panel}>
      {ivs.length === 0 ? <p className={s.quiet}>No interview yet.</p> : (
        <ul className={s.chain}>
          {ivs.map((i) => (
            <li key={i.id}>
              <a href={itemHref("rec-interview", i.id)}>{i.stageName}</a>
              <span>{formatDate(i.iso, lang)}, {i.time}</span>
              <span className={s.quiet}>{i.status === "booked" ? "Booked"
                : i.status === "held" ? `Waiting for ${i.missing.length} ` +
                  "scorecard" + (i.missing.length === 1 ? "" : "s")
                  : i.status === "done" ? "Done" : "Cancelled"}</span>
            </li>
          ))}
        </ul>
      )}
      {score !== null && (
        <div className={s.group}>
          <h3 className={s.h3}>Weighted score</h3>
          <p><strong>{score.score === null ? "No score yet"
            : `${score.score.toFixed(1)} of 5`}</strong></p>
          <p className={s.quiet}>{score.text}</p>
        </div>
      )}
      {rights.edit && req !== null && c.stageNow !== "rejected" &&
        c.stageNow !== "withdrawn" && c.stageNow !== "hired" && (
        <Book c={c} />
      )}
    </div>
  );
}

function Book(p: { c: CandView }) {
  const rec = useRec();
  const { data, state } = rec;
  const req = reqByKey(data, state, p.c.requisitionId)!;
  const stages = data.hiring.stages(req.hiringManagerId);
  const [stage, setStage] = useState(stages[0]?.name ?? "");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [off, setOff] = useState<string[]>([]);
  const chosen = stages.find((x) => x.name === stage) ?? stages[0]!;
  const panel = chosen.panel.map((x) => x.id).filter((id) =>
    !off.includes(id));
  const book = (): void => {
    if (slot === null || panel.length === 0) return;
    const invite = draftMessage("invite", { candidate: p.c.name,
      title: req.title, bank: data.companyName.en,
      slot: `${data.hiring.dateText(slot.iso)} at ${slot.time}` });
    rec.many([{ op: { kind: "interview-book", candId: p.c.id,
      stageName: stage, iso: slot.iso, time: slot.time,
      panelIds: panel } }, { op: { kind: "message", candId: p.c.id,
      message: "invite", text: invite } }], "Interview booked. The " +
      "panel is told in the app; the invitation is prepared for the " +
      "candidate, not sent.");
    setSlot(null);
  };
  return (
    <div className={s.group}>
      <h3 className={s.h3}>Book an interview</h3>
      <label className={s.field}>Round
        <select value={stage} onChange={(e) => { setStage(e.target.value);
          setOff([]); setSlot(null); }}>
          {stages.map((x) => <option key={x.name}>{x.name}</option>)}
        </select></label>
      <fieldset className={s.field}>
        <legend>Panel (from the requisition)</legend>
        <div className={s.row}>
          {chosen.panel.map((m) => (
            <label key={m.id}><input type="checkbox"
              checked={!off.includes(m.id)} onChange={() => {
                setSlot(null);
                setOff(off.includes(m.id) ? off.filter((x) => x !== m.id)
                  : [...off, m.id]); }} /> {m.name}</label>
          ))}
        </div>
      </fieldset>
      {panel.length > 0 && <Scheduler panelIds={panel} picked={slot}
        onPick={setSlot} />}
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={slot === null || panel.length === 0} onClick={book}>
          Book the interview</button>
      </div>
    </div>
  );
}

function DataTab(p: { c: CandView }) {
  const rec = useRec();
  const { data } = rec;
  const { lang } = useLocale();
  const { c } = p;
  const [why, setWhy] = useState("");
  return (
    <div className={s.panel}>
      <dl className={s.facts}>
        <dt>Why {theEmployer()} holds it</dt><dd>{c.consentNote}</dd>
        <dt>Kept until</dt><dd>{formatDate(c.keepUntilIso, lang)}
          <span className={s.quiet}> ({theEmployer()}'s own retention setting;
            no period is set by law)</span></dd>
        <dt>Talent pool</dt><dd>{c.poolNow ? "In the pool, with consent"
          : "Not in the pool"}</dd>
      </dl>
      <CandRetention c={c} />
      <div className={s.row}>
        {c.poolNow ? (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => rec.run({ kind: "pool", candId: c.id, on: false,
              consent: "" }, "Removed from the talent pool.")}>Take out of
            the talent pool</button>
        ) : (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={c.stageNow !== "rejected" &&
              c.stageNow !== "withdrawn"}
            onClick={() => rec.run({ kind: "pool", candId: c.id, on: true,
              consent: "The candidate agreed to be kept in the talent " +
                "pool." }, "Added to the talent pool, with their " +
                "consent.")}>Add to the talent pool (they agreed)</button>
        )}
      </div>
      <p className={s.quiet}>Add someone to the pool only when they have
        agreed. The app records that you confirmed it.</p>
      <div className={s.group}>
        <h3 className={s.h3}>Remove this person's data</h3>
        <label className={s.field}>Reason
          <select value={why} onChange={(e) => setWhy(e.target.value)}>
            <option value="">Choose</option>
            <option>The candidate asked for it to be removed</option>
            <option>The purpose has ended</option>
            <option>The retention period is over</option>
          </select></label>
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={why === ""} onClick={() => {
              rec.run({ kind: "erase", candId: c.id, reason: why },
                "The candidate's data was removed (the trail keeps the " +
                "fact, not the data).");
              location.hash = "#/people/recruiting/board";
            }}>Remove the data</button>
        </div>
        <p className={s.quiet}>Under the personal data law a person may
          ask for their data to be removed once the purpose has ended
          (Article 15, Federal Decree-Law 45 of 2021). Where another law
          requires keeping a record, keep it and say why.</p>
      </div>
    </div>
  );
}
