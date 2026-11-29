import { fils } from "@payroll/engine";
import { CostNote } from "../docread/CostNote";
import { DropBar } from "../docread/DropDocument";
import { useState } from "react";
import { mayView } from "../asks/model";
import { ChainSteps, longDate } from "../asks/parts";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { MessageButton } from "../messages/MessageButton";
import { NotFound } from "../people/papers/Outside";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { RecordTabs, Sheet } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { useItActions } from "./actions";
import { Fulfil } from "./Fulfil";
import {
  historyOf,
  itRowById,
  ownerOf,
  reminderOn,
  STATUS_STEPS,
  STATUS_TEXT,
  TONE,
  type ItRow,
} from "./model";
import s from "../asks/asks.module.css";

type Sh = "note" | "returned" | "declined" | null;

/** Where the request is, as steps the requester can follow. */
function Progress(p: { r: ItRow }) {
  const at = STATUS_STEPS.indexOf(p.r.view as never);
  return (
    <ol className={s.steps} aria-label="Status steps">
      {STATUS_STEPS.map((x, i) => (
        <li key={x} className={s.step} data-state={p.r.view === "declined"
          ? "todo" : i < at ? "done" : i === at ? (x === "delivered"
            ? "done" : "now") : "todo"}>
          <span className={s.mark} aria-hidden="true">{i + 1}</span>
          <span className={s.stepBody}>
            <span className={s.stepName}>{STATUS_TEXT[x]}</span>
            {x === "ordered" && p.r.expected !== null && (
              <span className={s.muted}>Expected {longDate(
                p.r.expected)}</span>)}
          </span>
        </li>
      ))}
      {p.r.view === "declined" && (
        <li className={s.step} data-state="stop">
          <span className={s.mark} aria-hidden="true">!</span>
          <span className={s.stepBody}>
            <span className={s.stepName}>Declined</span>
            <span className={s.muted}>{p.r.reason ?? ""}</span>
          </span>
        </li>)}
    </ol>
  );
}

/**
 * One IT request's page (`#/it/requests/<id>` for IT, HR and the GM;
 * `#/me/ask/<id>` for the requester and the signer): what it is, who
 * owns it, since when, the next steps (remind, escalate, message the
 * person, add a note) and the history on the side. The signer signs
 * off, returns or declines; IT fulfils (the Fulfilment tab).
 */
export function ItRecord(p: { id: string; back?: { label: string;
  href: string } }) {
  const { data, state } = useDemo();
  const act = useItActions();
  const [sheet, setSheet] = useState<Sh>(null);
  const [text, setText] = useState("");
  const r = itRowById(data, state, p.id);
  const back = p.back ?? (state.role === "it" || state.role === "hr" ||
    state.role === "gm" ? { label: "IT requests", href: hrefOf("it") }
    : { label: "Request something", href: hrefOf("me", "ask") });
  if (r === null || !mayView(data, state, r)) {
    return <NotFound what="request" back={back.label} href={back.href} />;
  }
  const me = act.me;
  const pr = r.progress;
  const myTurn = pr.state === "waiting" && pr.current?.personId === me;
  const signerTurn = myTurn && !r.atIt;
  const owner = ownerOf(data, r);
  const who = data.people.person(r.employeeId);
  const rec = data.signing.record(r.employeeId);
  const office = state.role === "hr" || state.role === "gm";
  const closed = r.view === "delivered" || r.view === "declined" ||
    r.view === "withdrawn";
  const due = reminderOn(r);
  const next = r.view === "waiting-signoff"
    ? `Waiting for ${pr.current!.name} (${pr.current!.roleText}) to ` +
      `sign off.${due === null ? "" : ` They are reminded on ${
        longDate(due)}.`} Nothing is ordered until then.`
    : r.view === "ready-to-order" ? `${r.atIt ? "IT" : ""} reserves, ` +
      "orders or gives it out. The stock is held for it already."
      : r.view === "ordered" ? `Ordered, expected ${r.expected === null
        ? "soon" : longDate(r.expected)}. IT sets it to ready to collect.`
        : r.view === "ready-to-collect" ? "Ready to collect at " +
          `${r.choices.site ?? "the site"}.`
          : r.view === "delivered" ? "Delivered. It shows under My " +
            "equipment on the profile."
            : r.view === "declined" ? `Declined${r.reason === null ? ""
              : `: ${r.reason}`}.`
              : r.view === "returned" ? `Returned: ${pr.last?.comment ??
                "see the comment"}.` : "Withdrawn.";
  const primary = signerTurn ? (
    <>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => act.sign(r, "signed", null)}>Sign off</button>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => setSheet("returned")}>Return with comment</button>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => setSheet("declined")}>Decline</button>
    </>
  ) : pr.state === "returned" && r.employeeId === me ? (
    <button type="button" className={`${b.btn} ${b.primary}`}
      onClick={() => act.resend(r)}>Send again</button>
  ) : pr.state === "waiting" && r.employeeId === me && !r.atIt ? (
    <button type="button" className={`${b.btn} ${b.quiet}`}
      onClick={() => act.withdraw(r)}>Withdraw</button>
  ) : undefined;
  const stop = (): void => {
    if (sheet === "returned" || sheet === "declined") {
      act.sign(r, sheet, text.trim());
    } else if (sheet === "note") act.note(r, text.trim());
    setSheet(null);
    setText("");
  };
  const facts: [string, string][] = [["Request", r.name],
    ["What", r.choices.model ?? r.choices.target ?? r.choices.topic ??
      r.choices.kind ?? ""],
    ["Why", r.choices.reason ?? r.choices.fault ?? r.choices.rights ??
      ""],
    ["How urgent", r.choices.urgency ?? ""],
    ["Needed by", r.choices.needed === undefined ? ""
      : longDate(r.choices.needed)],
    ["Deliver to", r.choices.site ?? ""],
    ["Note", r.choices.note ?? ""]];
  return (
    <>
      <DropBar target="it-cost" subject={r.id}
        label="Attach the supplier invoice" />
      <CostNote askId={r.id} />
      <RecordTabs title={r.name} back={back}
        lede={`${who?.name.en ?? ""}, ${who?.role.en ?? ""}${
          r.model === undefined ? "" : `. ${r.model.name}`}`}
        status={{ word: r.viewText, tone: TONE[r.view] }}
        stats={[{ label: "Since", value: longDate(r.sentOn) },
          { label: "Owner", value: owner.name },
          { label: "Cost class", value: r.costClass === null ? "None"
            : data.it.classText[r.costClass] }]}
        next={next} actions={primary}
        history={historyOf(data, state, r).map((h) => ({
          when: longDate(h.on), what: h.text }))}
        tabs={[
          { id: "request", label: "Request", render: () => (
            <div className={s.form}>
              <dl className={s.facts}>
                {facts.filter(([, v]) => v !== "").map(([k, v]) => (
                  <div key={k} className={s.factRow}>
                    <dt>{k}</dt><dd>{v}</dd></div>))}
                <div className={s.factRow}><dt>Employee</dt>
                  <dd>{rec.name}, {rec.number}, {rec.jobTitle}</dd></div>
                {office && r.cost > 0n && (
                  <div className={s.factRow}><dt>Cost</dt>
                    <dd><Money value={fils(r.cost)} size="sm" /></dd>
                  </div>)}
              </dl>
              <h2 className={s.sectionTitle}>Status</h2>
              <Progress r={r} />
              <h2 className={s.sectionTitle}>Next steps</h2>
              <div className={s.actions}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  disabled={closed} onClick={() => act.remind(r)}>
                  Remind {owner.name}</button>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  disabled={closed} onClick={() => act.escalate(r)}>
                  Escalate</button>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => setSheet("note")}>Add a note</button>
                <MessageButton personId={r.employeeId === me
                  ? owner.id : r.employeeId} />
              </div>
            </div>) },
          ...(state.role === "it" || office ? [{ id: "fulfil",
            label: "Fulfilment", render: () => <Fulfil r={r} /> }] : []),
          { id: "steps", label: "Who signs", render: () => (
            <ChainSteps chain={r.chain} signed={pr.signed}
              current={pr.current?.order ?? null}
              stopped={pr.state === "returned" || pr.state === "declined"
                ? pr.last : null} />) },
        ]} />
      <Sheet open={sheet !== null} onClose={() => setSheet(null)}
        title={sheet === "note" ? "Add a note" : sheet === "returned"
          ? "Return with a comment" : "Decline"}>
        <div className={s.form}>
          <label className={t.field}>{sheet === "note" ? "Note"
            : "Comment"}
            <textarea value={text} rows={3} onChange={(e) =>
              setText(e.target.value)} />
          </label>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={text.trim() === ""} onClick={stop}>
              {sheet === "note" ? "Save the note" : sheet === "returned"
                ? "Return" : "Decline"}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setSheet(null)}>Cancel</button>
          </div>
        </div>
      </Sheet>
    </>
  );
}
