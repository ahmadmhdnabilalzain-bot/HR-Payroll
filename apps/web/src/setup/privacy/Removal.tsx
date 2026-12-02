import { useId, useState } from "react";
import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import l from "../../ledger/ledger.module.css";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { Status, usePrivacyView, type PrivacyView } from "./common";
import { removalDefault } from "./policy";
import {
  policyHistory,
  waitingAsk,
  whyNot,
  type RemovalDraft,
  type Why,
} from "./removal";
import { handlingOf } from "./removal-data";
import { useSay, whyWord, type Say } from "./removal-words";
import s from "./privacy.module.css";

/** Try a step: dispatch it, or say why it was refused. */
export function useRemovalStep(v: PrivacyView) {
  const [why, setWhy] = useState<Why | null>(null);
  const go = (e: RemovalDraft): boolean => {
    const w = whyNot(v.state, removalDefault(), e);
    setWhy(w);
    if (w !== null) return false;
    v.dispatch({ type: "removal", event: e });
    return true;
  };
  return { why, go };
}

export function WhyLine(p: { why: Why | null; say: Say }) {
  if (p.why === null) return null;
  return <p className={l.alert} role="alert">{p.say(whyWord(p.why))}</p>;
}

/**
 * `#/setup/privacy/removal`: the client's policy for removal on request
 * (LEDGER 24dc). HR asks to change it with a reason; the General
 * manager signs it off or declines it. Off unless the client says on.
 */
export function Removal() {
  const v = usePrivacyView();
  const say = useSay();
  const toast = useToast();
  const step = useRemovalStep(v);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const log = v.state.removalLog;
  const ask = waitingAsk(log);
  const base = { by: v.meId, role: v.state.role, on: v.data.people.asOf };
  const date = (iso: string): string => formatDate(iso, v.lang);
  const sendAsk = (): void => {
    if (step.go({ ...base, kind: "policy-ask", to: !v.removalOn,
      reason })) {
      setReason("");
      toast.show(say("r.asked"));
    }
  };
  const decide = (verdict: "sign" | "decline"): void => {
    if (ask === undefined) return;
    if (step.go({ ...base, kind: "policy-decide", of: ask.seq, verdict,
      note })) {
      setNote("");
      toast.show(verdict === "decline" ? say("r.declined")
        : say(ask.to ? "r.signedOn" : "r.signedOff"));
    }
  };
  return (
    <div className={s.page}>
      <PageHead title={say("r.title")}
        lede={say(v.removalOn ? "r.ledeOn" : "r.ledeOff") +
          (v.canEdit ? "" : ` ${say("r.readOnly")}`)}
        back={{ label: say("r.back"),
          href: hrefOf("setup", "privacy", "settings") }}
        badge={<Status tone={v.removalOn ? "ok" : "none"}>
          {say("r.setting")}: {say(v.removalOn ? "r.on" : "r.off")}
        </Status>} />
      {ask !== undefined && (
        <Card as="section" ariaLabel={say("r.histWaiting")} container>
          <p role="status">{say(ask.to ? "r.waitingOn" : "r.waitingOff",
            { name: v.nameOf(ask.by), date: date(ask.on),
              reason: ask.reason })}</p>
          {v.state.role === "gm" && (
            <>
              <div className={l.field}>
                <label htmlFor="removal-note">{say("r.note")}</label>
                <input id="removal-note" className={l.input} value={note}
                  onChange={(e) => setNote(e.target.value)} />
              </div>
              <div className={l.acts}>
                <button type="button" className={`${b.btn} ${b.secondary}
                  ${s.tap}`} onClick={() => decide("decline")}>
                  {say("r.decline")}</button>
                <button type="button" className={`${b.btn} ${b.primary}
                  ${s.tap}`} onClick={() => decide("sign")}>
                  {say("r.sign")}</button>
              </div>
            </>
          )}
        </Card>
      )}
      {ask === undefined && v.state.role === "hr" && (
        <Card as="section" container>
          <div className={l.field}>
            <label htmlFor="removal-reason">{say("r.reason")}</label>
            <input id="removal-reason" className={l.input} value={reason}
              aria-describedby="removal-reason-help"
              onChange={(e) => setReason(e.target.value)} />
            <span id="removal-reason-help" className={s.small}>
              {say("r.reasonHelp")}</span>
          </div>
          <div className={l.acts}>
            <button type="button" className={`${b.btn} ${b.primary}
              ${s.tap}`} onClick={sendAsk}>
              {say(v.removalOn ? "r.askOff" : "r.askOn")}</button>
          </div>
        </Card>
      )}
      <WhyLine why={step.why} say={say} />
      <Handling v={v} say={say} />
      <History v={v} say={say} date={date} />
    </div>
  );
}

function Handling(p: { v: PrivacyView; say: Say }) {
  const { v, say } = p;
  const titleId = useId();
  return (
    <Card as="section" labelledBy={titleId} informational>
      <SectionHeader id={titleId} level={2} title={say("r.handling")} />
      <ul className={s.rows}>
        {v.src.categories.map((c) => (
          <li key={c.id} className={s.row}>
            <span className={s.rowMain}>{c.name}
              <small className={s.small}>{c.holds}</small></span>
            <span>{say(`h.${handlingOf(c.id)}`)}</span>
          </li>))}
      </ul>
    </Card>
  );
}

function History(p: { v: PrivacyView; say: Say;
  date: (iso: string) => string }) {
  const { v, say, date } = p;
  const rows = policyHistory(v.state.removalLog);
  const titleId = useId();
  return (
    <Card as="section" labelledBy={titleId} informational>
      <SectionHeader id={titleId} level={2} title={say("r.history")} />
      {rows.length === 0 ? <p className={l.note}>{say("r.noHistory")}</p>
        : (
          <ul className={s.rows}>
            {rows.map(({ ask, decision }) => (
              <li key={ask.seq} className={s.row}>
                <span className={s.rowMain}>
                  {say(ask.to ? "r.histOn" : "r.histOff",
                    { name: v.nameOf(ask.by), date: date(ask.on) })}
                  <small className={s.small}>{ask.reason}</small>
                </span>
                <span>{decision === undefined ? say("r.histWaiting")
                  : decision.verdict === "sign"
                    ? say("r.histSigned", { name: v.nameOf(decision.by),
                      date: date(decision.on) })
                    : say("r.histDeclined", { name: v.nameOf(decision.by),
                      date: date(decision.on), note: decision.note })}
                </span>
              </li>))}
          </ul>)}
    </Card>
  );
}
