import { seatOf } from "../nav/seats";
import { DropBar } from "../docread/DropDocument";
import { isHr } from "../people/expiry/model";
import { useState } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { mayView, seatOfState } from "../payables/access";
import { personFor } from "../demo/time-off";
import { dayText } from "../people/words";
import { NotFound } from "../people/papers/Outside";
import { DownloadPdf } from "../pdf";
import b from "../ui/button.module.css";
import { useMaskText } from "../ui/mask";
import { Money } from "../ui/Money";
import { RecordTabs, type StatusTone } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { CloseCase } from "./CloseCase";
import { FinancePanel, InvoicePanel, MoneyTrack, PayablePanel }
  from "./MoneyPanel";
import { DocList, Facts, Reminders, Steps, Thread } from "./Bits";
import { caseDoc } from "./casePdf";
import {
  buildEmail,
  buildPackage,
  caseById,
  caseHref,
  draftReply,
  portalHash,
  type CaseView,
  type QuoteView,
  type RequestView,
} from "./model";
import s from "./pro.module.css";
import { sayIn, type Say } from "./words";

/** What happens next, in one sentence. */
function nextOf(c: CaseView, hr: boolean, fin: boolean, say: Say)
  : string {
  const st = c.money.stage;
  const byStage: Partial<Record<typeof st, Parameters<Say>[0]>> = {
    finance: "next.finance", handoff: "next.handoff",
    payable: "next.payable", record: "next.record", work: "next.work",
    invoice: "next.invoice", "check-invoice": "next.checkInvoice",
    close: "next.close" };
  const word = byStage[st];
  if (!hr) {
    return fin && word !== undefined && st !== "work" && st !== "invoice"
      ? say(word) : "HR is handling this case.";
  }
  if (c.quotes.some((q) => q.decision === null)) {
    return "Review the quotation and sign it off or decline it.";
  }
  if (c.requests.some((r) => r.answer === null)) {
    return "The PRO has asked for something. Answer the request.";
  }
  if (word !== undefined) return say(word);
  switch (c.status) {
    case "shared": return "Waiting for the PRO to open the link.";
    case "seen": return "Waiting for the PRO's quotation.";
    case "quoted": return "Waiting for the PRO's next move.";
    case "signed-off": return "Ready to pay. The PRO starts the work.";
    case "in-progress": return "The PRO is working on the papers.";
    case "returned": return "Check the papers, then close the case.";
    case "closed": return "Nothing more to do.";
  }
}

const TONE: Record<string, StatusTone> = { closed: "done",
  returned: "ok", shared: "neutral" };

/** One request: a reply drafted from the data; HR sends or declines. */
function RequestRow(p: { c: CaseView; r: RequestView; hr: boolean }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const mask = useMaskText();
  const draft = draftReply(data, p.c, p.r);
  const [text, setText] = useState(draft.text);
  const me = data.employee(personFor(data, state.role)).name.en;
  const answer = (outcome: "sent" | "declined"): void => {
    dispatch({ type: "pro-answer", answer: { requestId: p.r.id, outcome,
      by: personFor(data, state.role), role: state.role,
      on: data.expiry.asOf, note: text.trim() === "" ? me : text.trim(),
      fileName: outcome === "sent" ? draft.fileName : null } });
    toast.show(outcome === "sent" ? "Reply sent to the PRO."
      : "Request declined.", () => dispatch({ type: "pro-unanswer",
      requestId: p.r.id }));
  };
  const word = p.r.kind === "authorisation-letter" ? "Send letter"
    : p.r.kind === "missing-document" ? "Send document" : "Send reply";
  return (
    <li>
      <div className={s.block}>
        <strong>{data.pro.askWord[p.r.kind]}</strong>
        <span className={s.meta}>{mask(p.r.detail)} ·{" "}
          {dayText(p.r.on, "en")}
        </span>
        {p.r.answer !== null ? (
          <span className={s.meta}>{p.r.answer.outcome === "sent"
            ? "Answered" : "Declined"}: {mask(p.r.answer.note)}
            {p.r.answer.fileName !== null
              ? ` (${p.r.answer.fileName})` : ""}</span>
        ) : p.hr ? (
          <>
            <div className={s.field}>
              <label htmlFor={`reply-${p.r.id}`}>Reply (drafted for you)
              </label>
              <textarea id={`reply-${p.r.id}`} value={text}
                onChange={(e) => setText(e.target.value)} />
            </div>
            {draft.fileName !== null && <span className={s.chip}>
              {draft.fileName}</span>}
            <span className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => answer("sent")}>{word}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => answer("declined")}>Decline</button>
            </span>
          </>
        ) : null}
      </div>
    </li>
  );
}

/** One quotation: its figures, what looks wrong, sign off or decline. */
function QuoteRow(p: { q: QuoteView; hr: boolean }) {
  const { data, state, dispatch } = useDemo();
  const say = sayIn(useLocale().lang);
  const toast = useToast();
  const mask = useMaskText();
  const [reason, setReason] = useState("");
  const q = p.q;
  const decide = (outcome: "signed-off" | "declined"): void => {
    dispatch({ type: "pro-decide", decision: { quoteId: q.id, outcome,
      by: personFor(data, state.role), role: state.role,
      on: data.expiry.asOf, reason: reason.trim() } });
    const inv = q.kind === "invoice";
    toast.show(outcome === "signed-off"
      ? (inv ? say("inv.toast") : "Quotation signed off.")
      : "Quotation declined.", () => dispatch({ type: "pro-undecide",
      quoteId: q.id }));
  };
  const kindWord = q.kind === "quotation" ? "Quotation" : "Invoice";
  return (
    <li>
      <div className={s.block}>
        <strong>{kindWord}, <Money value={q.total} /></strong>
        <Facts items={data.pro.feeKinds.map((k): [string, React.ReactNode] =>
          [data.pro.feeWord[k], <Money key={k} value={q.fees[k]} />])
          .concat([["What it covers", mask(q.description)],
            ["Valid until", dayText(q.validUntil, "en")],
            ["File", `${q.fileName} (${q.fileSize})`]])} />
        {q.flags.map((f) => <p key={f} className={s.flag}>{f}</p>)}
        {q.decision === null && p.hr && (
          <>
            <div className={s.field}>
              <label htmlFor={`why-${q.id}`}>Reason, if you decline (the
                PRO sees it)</label>
              <input id={`why-${q.id}`} value={reason}
                onChange={(e) => setReason(e.target.value)} />
            </div>
            <span className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => decide("signed-off")}>
                {q.kind === "invoice" ? say("inv.signOff")
                  : "Sign off quotation"}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => decide("declined")}>Decline</button>
            </span>
          </>
        )}
        {q.decision !== null && (
          <span className={s.meta}>
            {q.decision.outcome === "signed-off" ? "Signed off" : "Declined"}
            {" "}by {data.employee(q.decision.by).name.en} on{" "}
            {dayText(q.decision.on, "en")}
          </span>
        )}
      </div>
    </li>
  );
}

/** The case page for HR (the GM reads it): `#/people/papers/pro/<id>`. */
export function CaseRecord(p: { id: string }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { lang } = useLocale();
  const say = sayIn(lang);
  const c = caseById(data, state, p.id, lang);
  const hr = isHr(seatOf(state));
  const fin = mayView(seatOfState(state));
  if (c === undefined || c.row === undefined) {
    return <NotFound what="case" back="PRO cases" href={caseHref()} />;
  }
  const pkg = buildPackage(data, c.row, { ref: c.case.ref,
    note: c.case.note, deadline: c.case.deadline });
  const base = location.href.split("#")[0] ?? "";
  const email = buildEmail(pkg, c.case.pro, `${base}${portalHash(
    c.case.token)}`, { name: data.employee(c.case.sharedBy).name.en,
    role: "HR" }, data.companyName.en);
  const sentFiles = c.requests.flatMap((r) => r.answer?.fileName ?? []);
  const waiting = c.quotes.filter((q) => q.decision === null).length +
    c.requests.filter((r) => r.answer === null).length;
  return (
    <>
    <DropBar target="pro-quote" subject={c.case.id}
      label="Attach the PRO quotation or invoice" />
    <RecordTabs title={`${pkg.requestType}`} lede={`${pkg.holder}, ` +
      `${c.case.ref}`}
    back={{ label: "PRO cases", href: caseHref() }}
    status={{ word: data.pro.stepWord[c.status],
      tone: waiting > 0 ? "warn" : TONE[c.status] ?? "neutral" }}
    stats={[{ label: "PRO", value: c.case.pro.name },
      { label: "Needed by", value: dayText(c.case.deadline, "en") },
      { label: "The paper", value: pkg.paper.when }]}
    next={nextOf(c, hr, fin, say)}
    actions={<>
      {hr && <a className={`${b.btn} ${b.secondary}`}
        href={portalHash(c.case.token)}>Open as the PRO (demo)</a>}
    </>}
    history={c.history}
    tabs={[
      { id: "case", label: "Case", render: () => (
        <div className={s.stack}>
          <Steps c={c} />
          {c.readyToPay !== null && c.money.handoff === null && (
            <p className={s.line}><strong>{say("ready.head")}</strong>{" "}
              {say("ready.note")}</p>
          )}
          <MoneyTrack c={c} />
          <CloseCase c={c} hr={hr} />
          <Facts items={[["Request", pkg.requestType],
            ["Paper", `${pkg.paper.kind}, ${pkg.paper.number}`],
            ["Ends", dayText(pkg.paper.expiresOn, "en")],
            ["Urgency", pkg.urgencyWord],
            ["Shared by", data.employee(c.case.sharedBy).name.en],
            ["Note from HR", c.case.note === "" ? "None" : c.case.note]]} />
          <div className={s.block}>
            <h3>Reminders, automatic</h3>
            <Reminders list={c.reminders} />
          </div>
          <p className={s.note}>{data.pro.note}</p>
        </div>) },
      { id: "docs", label: "Documents", render: () => (
        <div className={s.stack}>
          <DocList docs={pkg.docs} sent={sentFiles} />
          <span className={s.row}>
            <DownloadPdf doc={() => caseDoc(pkg, c.case.pro.name)}
              menu={false} label="Download the case summary (PDF)" />
          </span>
        </div>) },
      { id: "thread", label: `Comments ${c.messages.length}`,
        render: () => <Thread c={c} as="hr" readOnly={!hr || c.closed}
          who={data.employee(personFor(data, state.role)).name.en} /> },
      { id: "requests", label: `Requests ${c.requests.length}`,
        render: () => c.requests.length === 0
          ? <p className={s.meta}>The PRO has made no request.</p>
          : <ul className={s.list}>{c.requests.map((r) =>
            <RequestRow key={r.id} c={c} r={r} hr={hr} />)}</ul> },
      { id: "quote", label: `Quotation ${c.quotes.length}`,
        render: () => c.quotes.length === 0
          ? <p className={s.meta}>No quotation or invoice yet.</p>
          : <ul className={s.list}>{c.quotes.filter((q) =>
            q.kind === "quotation").map((q) =>
            <QuoteRow key={q.id} q={q} hr={hr} />)}</ul> },
      { id: "finance", label: say("fin.title"), render: () => (
        <div className={s.stack}>
          <FinancePanel c={c} />
          <PayablePanel c={c} />
          <InvoicePanel c={c} hr={hr} />
          <ul className={s.list}>{c.quotes.filter((q) =>
            q.kind === "invoice").map((q) =>
            <QuoteRow key={q.id} q={q} hr={hr} />)}</ul>
        </div>) },
      { id: "email", label: "Email sent", render: () => (
        <section className={s.email} aria-label="Email as sent">
          <span className={s.meta}>To: {email.to}</span>
          <span className={s.meta}>Subject: {email.subject}</span>
          <pre>{email.body}</pre>
          <p className={s.note}>{data.pro.note}</p>
        </section>) },
    ]} />
    </>
  );
}
