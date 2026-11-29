import { useState } from "react";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { STAGE_LABEL } from "../cand";
import { nameOf, type CandView } from "../log";
import { reqByKey } from "../reqs";
import type { Decision, MessageKind } from "../../demo/recruiting-state";
import { draftMessage, MESSAGE_WORD, NOT_SENT } from "../words";
import { useRec } from "../useRec";
import s from "../recruiting.module.css";

const VERDICT: Record<Decision, string> = { shortlist: "Shortlist",
  offer: "Go to an offer", decline: "Decline", hold: "Hold" };

const MESSAGE_OF: Record<Decision, MessageKind | null> = {
  shortlist: null, offer: null, decline: "decline", hold: "hold" };

/**
 * A decision on a candidate: shortlist, offer, decline or hold, each
 * with a reason from a fixed list and a drafted in-app message. A
 * person decides; nothing here moves anyone by itself. The message is
 * saved as "Prepared, not sent".
 */
export function CandidateDecision(p: { c: CandView }) {
  const rec = useRec();
  const { data, state } = rec;
  const { lang } = useLocale();
  const { c } = p;
  const req = reqByKey(data, state, c.requisitionId);
  const [verdict, setVerdict] = useState<Decision>("shortlist");
  const [reason, setReason] = useState("");
  const [pool, setPool] = useState(false);
  const reasons = verdict === "decline" ? data.recruiting.declineReasons
    : verdict === "hold" ? data.recruiting.holdReasons
      : data.recruiting.shortlistReasons;
  const kind = MESSAGE_OF[verdict];
  const draft = kind === null ? "" : draftMessage(kind, { candidate:
    c.name, title: req?.title ?? "", bank: data.companyName.en,
  pool: verdict === "decline" && pool,
  update: data.hiring.dateText(data.hiring.addDays(data.hiring.asOf, 7)) });
  const closed = c.stageNow === "rejected" || c.stageNow === "withdrawn" ||
    c.stageNow === "hired";
  const record = (): void => {
    if (reason === "") return;
    const key = `stage:${c.id}`;
    const items: Parameters<typeof rec.many>[0] = [{ op: {
      kind: "decide", candId: c.id, verdict, reason, draft } }];
    if (kind !== null) items.push({ op: { kind: "message", candId: c.id,
      message: kind, text: draft } });
    const to = verdict === "decline" ? "rejected"
      : verdict === "shortlist" && (c.stageNow === "applied" ||
        c.stageNow === "screening") ? "interview" : null;
    if (to !== null) {
      items.push({ op: { kind: "stage", candId: c.id, from: c.stageNow,
        to, reason, couple: { key, set: { value: to, from: c.stageNow,
          by: rec.me, role: rec.role, on: rec.on }, before:
          state.moveSteps[key] ?? null } } });
    }
    if (verdict === "decline" && pool) {
      items.push({ op: { kind: "pool", candId: c.id, on: true,
        consent: "The candidate agreed to be kept in the talent pool." } });
    }
    rec.many(items, `${VERDICT[verdict]} recorded.${kind === null ? ""
      : " The message is prepared, not sent."}`);
    setReason("");
  };
  return (
    <div className={s.panel}>
      <p className={s.note}>A person decides. The scores help, they do not
        decide, and nothing here moves or rejects anyone by itself.</p>
      {closed ? <p className={s.quiet}>This candidate is {
        STAGE_LABEL[c.stageNow].toLowerCase()}. Earlier decisions are
        below.</p> : (
        <form className={s.group} onSubmit={(e) => { e.preventDefault();
          record(); }}>
          <label className={s.field}>Decision
            <select value={verdict} onChange={(e) => { setVerdict(
              e.target.value as Decision); setReason(""); }}>
              {(Object.keys(VERDICT) as Decision[]).filter((v) =>
                v !== "offer" || c.stageNow === "interview" ||
                c.stageNow === "offer").map((v) => (
                <option key={v} value={v}>{VERDICT[v]}</option>))}
            </select></label>
          <label className={s.field}>Reason
            <select value={reason} onChange={(e) =>
              setReason(e.target.value)}>
              <option value="">Choose</option>
              {reasons.map((r) => <option key={r}>{r}</option>)}
            </select></label>
          {verdict === "decline" && (
            <label><input type="checkbox" checked={pool}
              onChange={(e) => setPool(e.target.checked)} /> They agreed
              to be kept in the talent pool</label>
          )}
          {draft !== "" && (
            <div className={s.group}>
              <h3 className={s.h3}>Message for the candidate</h3>
              <div className={s.draft}>{draft}</div>
              <p className={s.quiet}>{NOT_SENT}</p>
            </div>
          )}
          {verdict === "offer" && (
            <p className={s.quiet}>The offer itself is prepared on the
              Offer tab, with the pay checked against the grade.</p>
          )}
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={reason === ""}>Record the decision</button>
          </div>
        </form>
      )}
      <div className={s.group}>
        <h3 className={s.h3}>Decisions</h3>
        {c.decisions.length === 0 ? <p className={s.quiet}>None yet.</p>
          : <ul className={s.chain}>{c.decisions.map((x) => (
            <li key={x.seq}><strong>{VERDICT[x.verdict]}</strong>
              <span>{x.reason}</span><span className={s.quiet}>{nameOf(
                data, x.by)}, {formatDate(x.on, lang)}</span></li>
          ))}</ul>}
      </div>
      <div className={s.group}>
        <h3 className={s.h3}>Messages prepared for the candidate</h3>
        {c.messages.length === 0 ? <p className={s.quiet}>None yet.</p>
          : c.messages.map((m) => (
            <div key={m.seq} className={s.group}>
              <p><strong>{MESSAGE_WORD[m.message]}</strong>{" "}
                <span className={s.quiet}>{formatDate(m.on, lang)}.
                  Prepared, not sent.</span></p>
              <div className={s.draft}>{m.text}</div>
            </div>
          ))}
      </div>
    </div>
  );
}
