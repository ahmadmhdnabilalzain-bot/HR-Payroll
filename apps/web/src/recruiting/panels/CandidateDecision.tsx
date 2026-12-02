import { useId, useState } from "react";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit/tone";
import { STAGE_KEY } from "../cand";
import { nameOf, type CandView } from "../log";
import { reqByKey } from "../reqs";
import type { Decision, MessageKind } from "../../demo/recruiting-state";
import { draftMessage, MESSAGE_KEY, notSentText } from "../words";
import { useRec } from "../useRec";
import k from "./CandidateDecision.module.css";

const VERDICT: Record<Decision, MessageKey> = {
  shortlist: "swRecruiting.decShortlist", offer: "swRecruiting.decOffer",
  decline: "swRecruiting.decDecline", hold: "swRecruiting.decHold" };

/** Each verdict's tone: its word always shows, the tone only helps. */
const TONE: Record<Decision, KitTone> = { shortlist: "info",
  offer: "accent", decline: "neutral", hold: "attention" };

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
  const { lang, t } = useLocale();
  const ids = useId();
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
    rec.many(items, t(kind === null ? "swRecruiting.decRecorded"
      : "swRecruiting.decRecordedMsg", { verdict: t(VERDICT[verdict]) }));
    setReason("");
  };
  return (
    <div className={k.panel}>
      <Card variant="tinted" tone="info" informational pad="sm">
        <p>{t("swRecruiting.decPersonDecides")}</p>
      </Card>
      {closed ? (
        <Card informational pad="md">
          <p className={k.quiet}>{t("swRecruiting.decClosed", {
            stage: t(STAGE_KEY[c.stageNow]).toLowerCase() })}</p>
        </Card>
      ) : (
        <Card container pad="md">
          <form className={k.stack} onSubmit={(e) => { e.preventDefault();
            record(); }}>
            <label className={k.field}>{t("swRecruiting.decDecision")}
              <select value={verdict} onChange={(e) => { setVerdict(
                e.target.value as Decision); setReason(""); }}>
                {(Object.keys(VERDICT) as Decision[]).filter((v) =>
                  v !== "offer" || c.stageNow === "interview" ||
                  c.stageNow === "offer").map((v) => (
                  <option key={v} value={v}>{t(VERDICT[v])}</option>))}
              </select></label>
            <label className={k.field}>{t("swRecruiting.decReason")}
              <select value={reason} onChange={(e) =>
                setReason(e.target.value)}>
                <option value="">{t("swRecruiting.decChoose")}</option>
                {reasons.map((r) => <option key={r}>{r}</option>)}
              </select></label>
            {verdict === "decline" && (
              <label className={k.check}>
                <input type="checkbox" checked={pool}
                  onChange={(e) => setPool(e.target.checked)} /> {t(
                  "swRecruiting.decPoolAgreed")}</label>
            )}
            {draft !== "" && (
              <div className={k.stack}>
                <SectionHeader level={3}
                  title={t("swRecruiting.decMessageFor")} />
                <div className={k.draft}>{draft}</div>
                <p className={k.quiet}>{notSentText(t)}</p>
              </div>
            )}
            {verdict === "offer" && (
              <p className={k.quiet}>{t("swRecruiting.decOfferNote")}</p>
            )}
            <div className={k.row}>
              <button type="submit" className={`${b.btn} ${b.primary}`}
                disabled={reason === ""}>{t("swRecruiting.decRecord")}</button>
            </div>
          </form>
        </Card>
      )}
      <Card as="section" informational pad="md" labelledBy={`${ids}-dec`}>
        <SectionHeader level={3} id={`${ids}-dec`}
          title={t("swRecruiting.decDecisions")} />
        <div className={k.stack}>
          {c.decisions.length === 0 ? <p className={k.quiet}>{t(
            "swRecruiting.decNone")}</p>
            : <ul className={k.list}>{c.decisions.map((x) => (
              <li key={x.seq}><StatusChip tone={TONE[x.verdict]}>{t(
                VERDICT[x.verdict])}</StatusChip>
                <span>{x.reason}</span><span className={k.quiet}>{nameOf(
                  data, x.by)}, {formatDate(x.on, lang)}</span></li>
            ))}</ul>}
        </div>
      </Card>
      <Card as="section" informational pad="md" labelledBy={`${ids}-msg`}>
        <SectionHeader level={3} id={`${ids}-msg`}
          title={t("swRecruiting.decMessages")} />
        <div className={k.stack}>
          {c.messages.length === 0 ? <p className={k.quiet}>{t(
            "swRecruiting.decNone")}</p>
            : c.messages.map((m) => (
              <div key={m.seq} className={k.stack}>
                <p><strong>{t(MESSAGE_KEY[m.message])}</strong>{" "}
                  <span className={k.quiet}>{t(
                    "swRecruiting.decPreparedNotSent", {
                      date: formatDate(m.on, lang) })}</span></p>
                <div className={k.draft}>{m.text}</div>
              </div>
            ))}
        </div>
      </Card>
    </div>
  );
}
