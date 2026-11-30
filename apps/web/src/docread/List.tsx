import { useState } from "react";
import b from "../ui/button.module.css";
import { MONEY_MASK } from "../ui/mask";
import { Empty, PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { useUi } from "../time/uiWords";
import { canOpen, canSignOff, targetsFor } from "./access";
import { CLASS_WORD, TARGET_WORD } from "./checks";
import type { Draft, Reading } from "./docread-state";
import { DropDocument } from "./DropDocument";
import { isMoneyKey } from "./mask";
import { parseFils, showFils } from "./money";
import { type Target } from "./types";
import { useDocread } from "./useDocread";
import s from "./docread.module.css";

const STATE_WORD: Record<Draft["state"], string> = { draft: "Draft",
  "handed-over": "Sent to its flow", "signed-off": "Signed off",
  declined: "Declined" };

const dayText = (iso: string): string => iso;

function summary(d: Draft, canSee: boolean): string {
  const v = d.values;
  const parts: string[] = [];
  const add = (k: keyof typeof v): void => {
    const x = v[k];
    if (x === undefined || x === "") return;
    parts.push(isMoneyKey(k) && !canSee ? MONEY_MASK : x);
  };
  if (d.target === "fine") { add("noticeNumber"); add("amount"); }
  else if (d.target === "employee-doc") {
    add("holder"); add("docType"); add("idExpires");
  } else { add("supplier"); add("number"); add("total"); }
  return parts.join(", ");
}

/** `#/docread`: the readings and the drafts waiting for a person. */
export function List(p: { bundle?: string }) {
  const dr = useDocread();
  const { state, data, me, seat, canSee, dispatch } = dr;
  const toast = useToast();
  const ui = useUi();
  const allowed = targetsFor(seat);
  const [target, setTarget] = useState<Target>(allowed[0] ?? "payable");
  const readings = state.readings.filter((r) => r.status !== "removed" &&
    (p.bundle === undefined || r.bundleId === p.bundle) &&
    canOpen(seat, r.target, r.by, me));
  const open = readings.filter((r) => r.status === "review");
  const drafts = state.drafts.filter((d) => {
    const r = state.readings.find((x) => x.id === d.readingId);
    return r !== undefined && canOpen(seat, d.target, d.by, me) &&
      (p.bundle === undefined || r.bundleId === p.bundle);
  });
  const name = (id: string): string => data.people.person(id)?.name.en ?? id;
  const decide = (d: Draft, v: "sign-off" | "decline"): void => {
    dispatch({ type: "docread-decide", draftId: d.id, verdict: v,
      by: me, on: dr.on, reason: "" });
    if (v === "sign-off" && d.target === "employee-doc" && d.ref !== null) {
      dispatch({ type: "expiry-upload", upload: { rowId: d.ref,
        fileName: state.readings.find((x) => x.id === d.readingId)
          ?.fileName ?? "document.pdf", by: me, role: state.role,
        on: dr.on } });
    }
    toast.show(v === "sign-off" ? "Draft signed off" : "Draft declined",
      () => {
        if (v === "sign-off" && d.target === "employee-doc" &&
          d.ref !== null) dispatch({ type: "expiry-unupload", rowId: d.ref });
        dispatch({ type: "docread-undecide", draftId: d.id });
      });
  };
  return (
    <div className={tpl.page}>
      <PageHead title="Documents read"
        lede={"Attach a document and I read it into a draft. A person " +
          "other than the one who attached it signs the draft off. " +
          "Nothing here changes pay."}
        state={drafts.length === 0 ? { word: ui("st.noDrafts") }
          : { word: ui("st.drafts", { n: drafts.length }) }} />
      {allowed.length > 0 && (
        <>
          <div className={s.fieldRow}>
            <label htmlFor="drop-target">Document is for</label>
            <select id="drop-target" value={target}
              onChange={(e) => setTarget(e.target.value as Target)}>
              {allowed.map((t) => <option key={t} value={t}>
                {TARGET_WORD[t]}</option>)}
            </select>
          </div>
          <DropDocument key={target} target={target} />
        </>)}
      {open.length > 0 && (
        <>
          <h2 className={s.h2}>To check ({open.length})</h2>
          <ul className={s.rows}>
            {open.map((r) => <ReadingRow key={r.id} r={r}
              who={name(r.by)} />)}
          </ul>
        </>)}
      <h2 className={s.h2}>Drafts ({drafts.length})</h2>
      {drafts.length === 0 && <Empty compact title="No drafts yet"
        why="A draft appears here once you prepare one from a reading." />}
      <ul className={s.rows}>
        {drafts.map((d) => {
          const mine = d.by === me;
          const may = canSignOff(seat, d.target) && !mine;
          const matched = d.ref !== null || (d.target !== "fine" &&
            d.target !== "employee-doc");
          return (
            <li key={d.id} className={s.row}>
              <div className={s.rowMain}>
                <strong>{TARGET_WORD[d.target]}</strong>
                <span>{summary(d, canSee)}</span>
                <span className={s.muted}>Attached by {name(d.by)} on{" "}
                  {dayText(d.on)}. <a href={`#/docread/r/${d.readingId}`}>
                    Open the reading</a></span>
                {d.target === "fine" && d.state === "draft" && (
                  <span className={s.muted}>{fineNote(d,
                    data.fleet.fines, canSee)}</span>)}
                {d.target === "employee-doc" && d.state === "draft" && (
                  <span className={s.muted}>{d.ref !== null
                    ? `Proposes a new end date: ${d.values.idExpires ?? ""}.`
                    : "No paper on file matches this name."}</span>)}
                {d.target === "payable" && d.state === "signed-off" && (
                  <span className={s.muted}>Ready to start a bill from.{" "}
                    <a href="#/payables/bills">Open Bills</a> to book it.
                  </span>)}
                {d.reason !== "" && <span>{d.reason}</span>}
              </div>
              <span className={s.status} data-state={d.state}>
                {STATE_WORD[d.state]}</span>
              <div className={s.rowActions}>
                {d.state === "draft" && may && (
                  <>
                    {matched && <button type="button"
                      className={`${b.btn} ${b.primary}`}
                      onClick={() => decide(d, "sign-off")}>Sign off
                    </button>}
                    <button type="button" className={`${b.btn} ${b.quiet}`}
                      onClick={() => decide(d, "decline")}>Decline</button>
                  </>)}
                {d.state === "draft" && !may && (
                  <span className={s.muted}>{mine
                    ? d.target === "expense" ? "Send it from My expenses."
                      : "Waiting for someone else to sign off."
                    : "You do not sign this one off."}</span>)}
                {d.state === "draft" && mine && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => dispatch({ type: "docread-unprepare",
                      draftId: d.id })}>Take back</button>)}
                {(d.state === "signed-off" || d.state === "declined") &&
                  d.decidedBy === me && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => {
                      if (d.state === "signed-off" && d.ref !== null &&
                        d.target === "employee-doc") {
                        dispatch({ type: "expiry-unupload", rowId: d.ref });
                      }
                      dispatch({ type: "docread-undecide",
                        draftId: d.id });
                    }}>Take back decision</button>)}
                {d.state === "handed-over" && d.target === "expense" && (
                  <a href="#/me/expenses">Open My expenses</a>)}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function fineNote(d: Draft, fines: readonly { id: string;
  amount: bigint }[], canSee: boolean): string {
  const f = fines.find((x) => x.id === d.ref);
  if (f === undefined) return "No fine on file has this notice number.";
  if (!canSee) return "Matches a fine on file (Fleet, Traffic fines).";
  const on = parseFils(d.values.amount ?? "");
  return `Matches a fine on file. On the notice ${d.values.amount ?? ""}, ` +
    `on file ${showFils(f.amount)}: ${on === f.amount ? "they agree"
      : "they differ, check before signing off"}. Signing off records ` +
    "the notice as seen; it changes no fine.";
}

function ReadingRow(p: { r: Reading; who: string }) {
  const r = p.r;
  return (
    <li className={s.row}>
      <div className={s.rowMain}>
        <a href={`#/docread/r/${r.id}`}><strong>{r.fileName}</strong></a>
        <span className={s.muted}>{r.result.ok
          ? `Read as ${CLASS_WORD[r.result.docClass]}`
          : r.result.message}
          {" "}for {TARGET_WORD[r.target]}, by {p.who}</span>
      </div>
      <span className={s.status} data-state="review">Check</span>
      <div className={s.rowActions}>
        <a href={`#/docread/r/${r.id}`}>Review</a>
      </div>
    </li>
  );
}
