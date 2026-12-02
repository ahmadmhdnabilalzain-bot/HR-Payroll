import { useState } from "react";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { Money } from "../../ui/Money";
import { candScore, FORWARD, STAGE_KEY, stageAge } from "../cand";
import { candViews, intViews, nameOf, type CandView } from "../log";
import { rightsFor, type Rights } from "../access";
import { bandCheck } from "../offers";
import { reqByKey } from "../reqs";
import type { Slot } from "../slots";
import { draftMessage } from "../words";
import { useRec } from "../useRec";
import { CandRetention } from "../../hirecost/CandRetention";
import { CandTagSection } from "../../candtags/CandTagSection";
import { CandidateDecision } from "./CandidateDecision";
import { CandidateOffer } from "./CandidateOffer";
import { PortalLink } from "./PortalLink";
import { SOURCE_KEY } from "./AddCandidate";
import { Scheduler } from "./Scheduler";
import { Tabs } from "./Tabs";
import s from "./CandidatePanel.module.css";
import { theEmployer } from "../../tenant/say";
import { noteText, sourceText } from "../../jobboards/connectors";

/**
 * A candidate on the item page: profile, interviews and scores,
 * decision and messages, offer, and data. What shows depends on the
 * viewer (access.ts): a hiring manager or an interviewer sees no
 * nationality, no pay expectation and no contact details.
 */
export function CandidatePanel(p: { id: string }) {
  const rec = useRec();
  const { t } = useLocale();
  const { data, state } = rec;
  const c = candViews(data, state).find((x) => x.id === p.id);
  if (c === undefined) {
    return <p className={s.quiet}>{t("swRecruiting.cpRemoved")}</p>;
  }
  const rights = rightsFor(data, state, c);
  if (!rights.open) {
    return (
      <Card variant="tinted" tone="attention" pad="md" informational>
        <p className={s.body}>{t("swRecruiting.cpNotYours")}</p>
      </Card>
    );
  }
  const tabs = [
    { id: "profile", label: t("swRecruiting.cpTabProfile"), body: <Profile c={c}
      rights={rights} /> },
    { id: "interviews", label: t("swRecruiting.cpTabInterviews"),
      body: <Interviews c={c} rights={rights} /> },
    ...(rights.edit ? [{ id: "decision", label: t("swRecruiting.cpTabDecision"),
      body: <CandidateDecision c={c} /> }] : []),
    ...(rights.offers ? [{ id: "offer", label: t("swRecruiting.cpTabOffer"),
      body: <CandidateOffer c={c} rights={rights} /> }] : []),
    ...(rights.edit ? [{ id: "data", label: t("swRecruiting.cpTabData"),
      body: <DataTab c={c} /> }] : [])];
  return <Tabs label={t("swRecruiting.cpTabsLabel")} tabs={tabs} />;
}

function Profile(p: { c: CandView; rights: Rights }) {
  const rec = useRec();
  const { data, state } = rec;
  const { lang, t } = useLocale();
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
        null } }, `${c.name}: ${t(STAGE_KEY[to])}.`);
  };
  return (
    <div className={s.panel}>
      <Card pad="md" container>
        <dl className={s.facts}>
          <dt>{t("swRecruiting.cpRole")}</dt><dd>{req === null
            ? c.requisitionId
            : <a href={itemHref("rec-requisition", req.key)}>{t(
              "swRecruiting.cpRoleGrade", { title: req.title,
                grade: req.grade })}</a>}</dd>
          <dt>{t("swRecruiting.cpStage")}</dt><dd>{t(STAGE_KEY[c.stageNow])}{
            age.owner === "" ? "" : t("swRecruiting.cpWith",
              { owner: age.owner })}. {t("swRecruiting.cpDaysInStage",
            { count: age.days })}{age.target > 0 ? t("swRecruiting.cpTarget",
            { n: age.target }) : ""}.{age.late && <span className={s.late}>
            {" "}{t("swRecruiting.cpLate")}</span>}</dd>
          <dt>{t("swRecruiting.cpApplied")}</dt><dd>{t(
            "swRecruiting.cpAppliedThrough", { date: formatDate(c.appliedIso,
              lang), source: (SOURCE_KEY[c.source] === undefined
              ? sourceText(c.source, lang)
              : t(SOURCE_KEY[c.source]!)).toLowerCase() })}{rights.contact
            && c.referrerId !== null ? t("swRecruiting.cpReferredBy",
              { name: nameOf(data, c.referrerId) }) : ""}</dd>
          <dt>{t("swRecruiting.cpCv")}</dt><dd>{c.cvFile === "" ? t(
            "swRecruiting.cpNoCv") : c.cvFile}
            <span className={s.quiet}> {t("swRecruiting.cpCvNote")}</span></dd>
          <dt>{t("swRecruiting.cpDocuments")}</dt><dd>{[...c.documents,
            ...c.extraDocs].join(", ") || t("swRecruiting.cpNone")}</dd>
          {rights.contact && (<><dt>{t("swRecruiting.cpContact")}</dt><dd>{
            c.email}, {c.phone}</dd></>)}
          {rights.nationality && (<><dt>{t("swRecruiting.cpNationality")}</dt>
            <dd>{c.nationality}{c.uaeNational ? t(
              "swRecruiting.cpUaeNational") : ""}
            <span className={s.quiet}> {t("swRecruiting.cpNatNote",
              { employer: theEmployer() })}</span>
          </dd></>)}
          {rights.expectation && (<><dt>{t("swRecruiting.cpPayAsked")}</dt><dd>
            {c.expectation === 0n ? t("swRecruiting.cpNotGiven") : <><Money
              value={c.expectation} size="sm" /> {t(
              "swRecruiting.cpAMonthBasic")}</>}
            {band !== null && !band.ok && (
              <span className={s.late}> {t(
                "swRecruiting.cpOutsideBand")}</span>)}
          </dd></>)}
        </dl>
      </Card>
      {c.note !== "" && rights.contact && (
        <Card pad="md" informational>
          <p className={s.body}>{noteText(c.note, lang)}</p>
        </Card>
      )}
      <CandTagSection c={c} />
      {rights.edit && (c.stageNow === "applied" ||
        c.stageNow === "screening" || c.stageNow === "interview") && (
        <div className={s.row}>
          {next !== undefined && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => move(next as "screening" | "interview")}>
              {t("swRecruiting.boardMoveTo", {
                stage: t(STAGE_KEY[next]) })}</button>)}
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => move("withdrawn")}>{t(
            "swRecruiting.cpWithdrew")}</button>
        </div>
      )}
      <Card as="section" container pad="md"
        ariaLabel={t("swRecruiting.cpNotes")}>
        <SectionHeader level={3} title={t("swRecruiting.cpNotes")} />
        {c.notes.length === 0 ? <p className={s.quiet}>{t(
          "swRecruiting.cpNoNotes")}</p>
          : <ul className={s.list}>{c.notes.map((n) => (
            <li key={n.seq}><span>{n.text}</span><span className={s.quiet}>
              {nameOf(data, n.by)}, {formatDate(n.on, lang)}</span></li>
          ))}</ul>}
        {(rights.edit || hm) && (
          <form className={s.row} onSubmit={(e) => { e.preventDefault();
            if (note.trim() === "") return;
            rec.run({ kind: "cand-note", candId: c.id, text: note.trim() },
              t("swRecruiting.cpNoteSaved")); setNote(""); }}>
            <label className={s.field}>{t("swRecruiting.cpAddNote")}
              <input value={note} onChange={(e) => setNote(e.target.value)}
              /></label>
            <button type="submit" className={`${b.btn} ${b.secondary}`}
              disabled={note.trim() === ""}>{t(
                "swRecruiting.cpSaveNote")}</button>
          </form>
        )}
      </Card>
      <PortalLink c={c} />
      {rights.edit && (
        <form className={s.row} onSubmit={(e) => { e.preventDefault();
          if (doc.trim() === "") return;
          rec.run({ kind: "cand-doc", candId: c.id, file: doc.trim() },
            t("swRecruiting.cpDocAdded")); setDoc(""); }}>
          <label className={s.field}>{t("swRecruiting.cpAttachByName")}
            <input value={doc} placeholder={t(
              "swRecruiting.cpDocPlaceholder")}
              onChange={(e) => setDoc(e.target.value)} /></label>
          <button type="submit" className={`${b.btn} ${b.secondary}`}
            disabled={doc.trim() === ""}>{t(
              "swRecruiting.cpAttach")}</button>
        </form>
      )}
    </div>
  );
}

function Interviews(p: { c: CandView; rights: Rights }) {
  const rec = useRec();
  const { data, state } = rec;
  const { lang, t } = useLocale();
  const { c, rights } = p;
  const ivs = intViews(data, state).filter((i) => i.candidateId === c.id);
  const req = reqByKey(data, state, c.requisitionId);
  const sees = rights.edit || rights.why !== "Interviewer";
  const score = sees ? candScore(data, state, c) : null;
  return (
    <div className={s.panel}>
      {ivs.length === 0 ? <p className={s.quiet}>{t(
        "swRecruiting.cpNoInterview")}</p> : (
        <Card pad="md" container>
          <ul className={s.list}>
            {ivs.map((i) => (
              <li key={i.id}>
                <a href={itemHref("rec-interview", i.id)}>{i.stageName}</a>
                <span>{formatDate(i.iso, lang)}, {i.time}</span>
                <span className={s.quiet}>{i.status === "booked"
                  ? t("swRecruiting.ivWordBooked") : i.status === "held"
                    ? t("swRecruiting.cpWaitingCards",
                      { count: i.missing.length }) : i.status === "done"
                      ? t("swRecruiting.ivWordDone")
                      : t("swRecruiting.ivWordCancelled")}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {score !== null && (
        <Card as="section" pad="md" informational
          ariaLabel={t("swRecruiting.cpWeighted")}>
          <SectionHeader level={3} title={t("swRecruiting.cpWeighted")} />
          <p><strong className={s.score}>{score.score === null
            ? t("swRecruiting.cpNoScore")
            : t("swRecruiting.cpScoreOf5", {
              score: score.score.toFixed(1) })}</strong></p>
          <p className={s.quiet}>{score.text}</p>
        </Card>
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
  const { t } = useLocale();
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
      message: "invite", text: invite } }],
    t("swRecruiting.cpBooked"));
    setSlot(null);
  };
  return (
    <Card as="section" container pad="md"
      ariaLabel={t("swRecruiting.cpBook")}>
      <SectionHeader level={3} title={t("swRecruiting.cpBook")} />
      <div className={s.form}>
        <label className={s.field}>{t("swRecruiting.cpRound")}
          <select value={stage} onChange={(e) => { setStage(e.target.value);
            setOff([]); setSlot(null); }}>
            {stages.map((x) => <option key={x.name}>{x.name}</option>)}
          </select></label>
        <fieldset className={s.fieldset}>
          <legend>{t("swRecruiting.cpPanel")}</legend>
          <div className={s.checks}>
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
            {t("swRecruiting.cpBookBtn")}</button>
        </div>
      </div>
    </Card>
  );
}

function DataTab(p: { c: CandView }) {
  const rec = useRec();
  const { data } = rec;
  const { lang, t } = useLocale();
  const { c } = p;
  const [why, setWhy] = useState("");
  return (
    <div className={s.panel}>
      <Card pad="md" informational>
        <dl className={s.facts}>
          <dt>{t("swRecruiting.cpWhyHolds", { employer: theEmployer() })}
          </dt><dd>{c.consentNote}</dd>
          <dt>{t("swRecruiting.cpKeptUntil")}</dt><dd>{formatDate(
            c.keepUntilIso, lang)}
            <span className={s.quiet}> {t("swRecruiting.cpRetentionNote",
              { employer: theEmployer() })}</span></dd>
          <dt>{t("swRecruiting.cpPool")}</dt><dd>{c.poolNow
            ? t("swRecruiting.cpInPool") : t("swRecruiting.cpNotInPool")}</dd>
        </dl>
      </Card>
      <CandRetention c={c} />
      <div className={s.row}>
        {c.poolNow ? (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => rec.run({ kind: "pool", candId: c.id, on: false,
              consent: "" }, t("swRecruiting.cpPoolRemoved"))}>{t(
              "swRecruiting.cpPoolOut")}</button>
        ) : (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={c.stageNow !== "rejected" &&
              c.stageNow !== "withdrawn"}
            onClick={() => rec.run({ kind: "pool", candId: c.id, on: true,
              consent: "The candidate agreed to be kept in the talent " +
                "pool." }, t("swRecruiting.cpPoolAdded"))}>{t(
              "swRecruiting.cpPoolAdd")}</button>
        )}
      </div>
      <p className={s.quiet}>{t("swRecruiting.cpPoolNote")}</p>
      <Card as="section" container pad="md"
        ariaLabel={t("swRecruiting.cpEraseTitle")}>
        <SectionHeader level={3} title={t("swRecruiting.cpEraseTitle")} />
        <label className={s.field}>{t("swRecruiting.cpEraseReason")}
          <select value={why} onChange={(e) => setWhy(e.target.value)}>
            <option value="">{t("swRecruiting.cpChoose")}</option>
            <option value="The candidate asked for it to be removed">{t(
              "swRecruiting.cpReasonAsked")}</option>
            <option value="The purpose has ended">{t(
              "swRecruiting.cpReasonPurpose")}</option>
            <option value="The retention period is over">{t(
              "swRecruiting.cpReasonRetention")}</option>
          </select></label>
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={why === ""} onClick={() => {
              rec.run({ kind: "erase", candId: c.id, reason: why },
                t("swRecruiting.cpErased"));
              location.hash = "#/people/recruiting/board";
            }}>{t("swRecruiting.cpEraseBtn")}</button>
        </div>
        <p className={s.quiet}>{t("swRecruiting.cpEraseNote")}</p>
      </Card>
    </div>
  );
}
