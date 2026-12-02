import { useState } from "react";
import type { SubjectRequest } from "./source";
import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import l from "../../ledger/ledger.module.css";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { Status, type PrivacyView } from "./common";
import { removalDefault } from "./policy";
import { removalReportOf } from "./removal-view";
import { RemovalReport } from "./RemovalReport";
import { WhyLine, useRemovalStep } from "./Removal";
import {
  anonymisedOf,
  chainState,
  nextRole,
  reduceRemoval,
  stepsOf,
  whyNot,
  type ChainState,
} from "./removal";
import { useSay, type WordKey } from "./removal-words";
import s from "./privacy.module.css";

const CHAIN: Record<ChainState, WordKey> = { hr: "q.hr", gm: "q.gm",
  declined: "q.declined", signed: "q.signed", anonymised: "q.anonymised" };

/**
 * The Removal tab of an erasure request. Off: the policy in plain
 * words, and a link to it. On: the chain (HR, then the General
 * manager), the steps so far, and what removal changes and keeps.
 */
export function RemovalTab(p: { v: PrivacyView; r: SubjectRequest }) {
  const { v, r } = p;
  const say = useSay();
  const toast = useToast();
  const step = useRemovalStep(v);
  const [note, setNote] = useState("");
  const log = v.state.removalLog;
  const done = anonymisedOf(log, r.id);
  const report = removalReportOf(v, r.employeeId);
  const policy = (
    <a className={`${b.btn} ${b.secondary} ${s.tap}`}
      href={hrefOf("setup", "privacy", "removal")}>{say("q.policy")}</a>);
  if (!v.removalOn && done === undefined) {
    return (
      <div className={s.grid}>
        <Card container>
          <p role="status">{say("q.off")}</p>
          <div className={l.acts}>{policy}</div>
        </Card>
      </div>
    );
  }
  const state = chainState(log, r.id);
  const need = nextRole(state);
  const mine = need !== null && need === v.state.role && v.removalOn;
  const base = { by: v.meId, role: v.state.role, on: v.data.people.asOf,
    request: r.id };
  const decide = (verdict: "sign" | "decline"): void => {
    if (!step.go({ ...base, kind: "step", verdict, note })) return;
    setNote("");
    if (verdict === "decline") {
      toast.show(say("q.toastDeclined"));
      return;
    }
    if (need === "gm" && report !== null) {
      // The General manager's sign-off completes the chain: anonymise
      // (checked against the state with the sign-off in it).
      const signed = reduceRemoval(v.state, { type: "removal",
        event: { ...base, kind: "step", verdict, note } }, removalDefault());
      const e = { ...base, kind: "anonymise" as const,
        employeeId: r.employeeId, pseudonym: report.report.pseudonym };
      if (whyNot(signed, removalDefault(), e) === null) {
        v.dispatch({ type: "removal", event: e });
      }
      toast.show(say("q.toastAnon", { name: r.name,
        pseudonym: report.shown }));
    } else toast.show(say("q.toastSigned", { name: r.name }));
  };
  const steps = stepsOf(log, r.id);
  const stepRow = (i: 0 | 1) => {
    const x = steps[i];
    return (
      <li key={i} className={s.row}>
        <span className={s.rowMain}>{say(i === 0 ? "q.stepHr"
          : "q.stepGm")}</span>
        <span>{x === undefined ? say("q.notYet") : say("q.stepBy", {
          verdict: say(x.verdict === "sign" ? "q.signedWord"
            : "q.declinedWord"), name: v.nameOf(x.by),
          date: formatDate(x.on, v.lang) })}
          {x !== undefined && x.note !== "" && (
            <small className={s.small}>{x.note}</small>)}</span>
      </li>);
  };
  return (
    <div className={s.grid}>
      <Card as="section" container>
        <div className={s.body}>
          <Status tone={state === "declined" ? "danger" : state ===
            "anonymised" ? "ok" : "warn"}>
            {say(CHAIN[state], { pseudonym: report?.shown ?? "" })}</Status>
          <ul className={s.rows}>{stepRow(0)}{stepRow(1)}</ul>
          {mine && (
            <>
              <div className={l.field}>
                <label htmlFor="removal-step-note">{say("q.note")}</label>
                <input id="removal-step-note" className={l.input}
                  value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <div className={l.acts}>
                <button type="button" className={`${b.btn} ${b.secondary}
                  ${s.tap}`} onClick={() => decide("decline")}>
                  {say("q.decline")}</button>
                <button type="button" className={`${b.btn} ${b.primary}
                  ${s.tap}`} onClick={() => decide("sign")}>
                  {say("q.signRemoval")}</button>
              </div>
            </>
          )}
          <WhyLine why={step.why} say={say} />
          <div className={l.acts}>{policy}</div>
        </div>
      </Card>
      {report !== null && (
        <RemovalReport view={report} done={done !== undefined} />)}
    </div>
  );
}
