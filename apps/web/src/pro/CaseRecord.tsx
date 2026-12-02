import { seatOf } from "../nav/seats";
import { DropBar } from "../docread/DropDocument";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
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
      ? say(word) : say("cr.handling");
  }
  if (c.quotes.some((q) => q.decision === null)) {
    return say("cr.review");
  }
  if (c.requests.some((r) => r.answer === null)) {
    return say("cr.asked");
  }
  if (word !== undefined) return say(word);
  switch (c.status) {
    case "shared": return say("cr.wShared");
    case "seen": return say("cr.wSeen");
    case "quoted": return say("cr.wQuoted");
    case "signed-off": return say("cr.wSigned");
    case "in-progress": return say("cr.wProg");
    case "returned": return say("cr.wRet");
    case "closed": return say("cr.wClosed");
  }
}

const TONE: Record<string, StatusTone> = { closed: "done",
  returned: "ok", shared: "neutral" };

/** One request: a reply drafted from the data; HR sends or declines. */
function RequestRow(p: { c: CaseView; r: RequestView; hr: boolean }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const say = sayIn(useLocale().lang);
  const mask = useMaskText();
  const draft = draftReply(data, p.c, p.r);
  const [text, setText] = useState(draft.text);
  const me = data.employee(personFor(data, state.role)).name.en;
  const answer = (outcome: "sent" | "declined", reason = ""): void => {
    dispatch({ type: "pro-answer", answer: { requestId: p.r.id, outcome,
      by: personFor(data, state.role), role: state.role,
      on: data.expiry.asOf, note: text.trim() === "" ? me : text.trim(),
      fileName: outcome === "sent" ? draft.fileName : null, reason } });
    toast.show(outcome === "sent" ? say("cr.repSent")
      : say("cr.reqDecl"), () => dispatch({ type: "pro-unanswer",
      requestId: p.r.id }));
  };
  const word = p.r.kind === "authorisation-letter" ? say("cr.sendLetter")
    : p.r.kind === "missing-document" ? say("cr.sendDoc")
      : say("cr.sendReply");
  return (
    <li>
      <div className={s.block}>
        <strong>{data.pro.askWord[p.r.kind]}</strong>
        <span className={s.meta}>{mask(p.r.detail)} ·{" "}
          {dayText(p.r.on, "en")}
        </span>
        {p.r.answer !== null ? (
          <>
            <span className={s.meta}>{p.r.answer.outcome === "sent"
              ? say("pp.answered") : say("pp.declined")}:{" "}
              {mask(p.r.answer.note)}
              {p.r.answer.fileName !== null
                ? ` (${p.r.answer.fileName})` : ""}</span>
            {p.r.answer.outcome === "declined" && (
              <DeclineReason reason={p.r.answer.reason ?? null} />
            )}
          </>
        ) : p.hr ? (
          <>
            <div className={s.field}>
              <label htmlFor={`reply-${p.r.id}`}>{say("cr.reply")}
              </label>
              <textarea id={`reply-${p.r.id}`} value={text}
                onChange={(e) => setText(e.target.value)} />
            </div>
            {draft.fileName !== null && <span className={s.chip}>
              {draft.fileName}</span>}
            <span className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => answer("sent")}>{word}</button>
              <DeclineControl label={say("cr.decline")}
                title={say("dec.requestTitle")}
                submitLabel={say("cr.decline")}
                className={`${b.btn} ${b.quiet}`}
                onDecline={(reason) => answer("declined", reason)} />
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
  const { t } = useLocale();
  const q = p.q;
  const decide = (outcome: "signed-off" | "declined", reason = ""): void => {
    dispatch({ type: "pro-decide", decision: { quoteId: q.id, outcome,
      by: personFor(data, state.role), role: state.role,
      on: data.expiry.asOf, reason } });
    const inv = q.kind === "invoice";
    toast.show(outcome === "signed-off"
      ? (inv ? say("inv.toast") : say("cr.qSigned"))
      : say("cr.qDeclined"), () => dispatch({ type: "pro-undecide",
      quoteId: q.id }));
  };
  const kindWord = q.kind === "quotation" ? say("pp.quotation")
    : say("pp.invoice");
  return (
    <li>
      <div className={s.block}>
        <strong>{kindWord}, <Money value={q.total} /></strong>
        <Facts items={data.pro.feeKinds.map((k): [string, React.ReactNode] =>
          [data.pro.feeWord[k], <Money key={k} value={q.fees[k]} />])
          .concat([[say("cr.covers"), mask(q.description)],
            [t("swProMeDocs.proValidUntil"), dayText(q.validUntil, "en")],
            [say("cr.file"), `${q.fileName} (${q.fileSize})`]])} />
        {q.flags.map((f) => <p key={f} className={s.flag}>{f}</p>)}
        {q.decision === null && p.hr && (
          <>
            <span className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => decide("signed-off")}>
                {q.kind === "invoice" ? say("inv.signOff")
                  : say("cr.signQ")}</button>
              <DeclineControl label={say("cr.decline")}
                title={say("dec.quoteTitle")}
                submitLabel={say("cr.decline")}
                className={`${b.btn} ${b.quiet}`}
                onDecline={(why) => decide("declined", why)} />
            </span>
          </>
        )}
        {q.decision !== null && (
          <span className={s.meta}>
            {say("cr.decBy", {
              what: q.decision.outcome === "signed-off"
                ? say("pp.signedOff") : say("pp.declined"),
              who: data.employee(q.decision.by).name.en,
              day: dayText(q.decision.on, "en") })}
          </span>
        )}
        {q.decision?.outcome === "declined" && (
          <DeclineReason reason={q.decision.reason} />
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
    return <NotFound what="case" back={say("cr.cases")} href={caseHref()} />;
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
      label={say("cr.attach")} />
    <RecordTabs title={`${pkg.requestType}`} lede={`${pkg.holder}, ` +
      `${c.case.ref}`}
    back={{ label: say("cr.cases"), href: caseHref() }}
    status={{ word: data.pro.stepWord[c.status],
      tone: waiting > 0 ? "warn" : TONE[c.status] ?? "neutral" }}
    stats={[{ label: say("cr.pro"), value: c.case.pro.name },
      { label: say("f.needed"), value: dayText(c.case.deadline, "en") },
      { label: say("f.thePaper"), value: pkg.paper.when }]}
    next={nextOf(c, hr, fin, say)}
    actions={<>
      {hr && <a className={`${b.btn} ${b.secondary}`}
        href={portalHash(c.case.token)}>{say("cr.openPro")}</a>}
    </>}
    history={c.history}
    tabs={[
      { id: "case", label: say("cr.case"), render: () => (
        <div className={s.stack}>
          <Steps c={c} />
          {c.readyToPay !== null && c.money.handoff === null && (
            <p className={s.line}><strong>{say("ready.head")}</strong>{" "}
              {say("ready.note")}</p>
          )}
          <MoneyTrack c={c} />
          <CloseCase c={c} hr={hr} />
          <Facts items={[[say("f.request"), pkg.requestType],
            [say("f.paper"), `${pkg.paper.kind}, ${pkg.paper.number}`],
            [say("f.ends"), dayText(pkg.paper.expiresOn, "en")],
            [say("f.urgency"), pkg.urgencyWord],
            [say("f.sharedBy"), data.employee(c.case.sharedBy).name.en],
            [say("f.note"), c.case.note === "" ? say("f.none")
              : c.case.note]]} />
          <div className={s.block}>
            <h3>{say("bit.autoHead")}</h3>
            <Reminders list={c.reminders} />
          </div>
          <p className={s.note}>{data.pro.note}</p>
        </div>) },
      { id: "docs", label: say("pp.docs"), render: () => (
        <div className={s.stack}>
          <DocList docs={pkg.docs} sent={sentFiles} />
          <span className={s.row}>
            <DownloadPdf doc={() => caseDoc(pkg, c.case.pro.name)}
              menu={false} label={say("pp.dlPdf")} />
          </span>
        </div>) },
      { id: "thread", label: say("cr.commentsN", { n: c.messages.length }),
        render: () => <Thread c={c} as="hr" readOnly={!hr || c.closed}
          who={data.employee(personFor(data, state.role)).name.en} /> },
      { id: "requests", label: say("cr.requestsN", { n: c.requests.length }),
        render: () => c.requests.length === 0
          ? <p className={s.meta}>{say("cr.noReq")}</p>
          : <ul className={s.list}>{c.requests.map((r) =>
            <RequestRow key={r.id} c={c} r={r} hr={hr} />)}</ul> },
      { id: "quote", label: say("cr.quoteN", { n: c.quotes.length }),
        render: () => c.quotes.length === 0
          ? <p className={s.meta}>{say("cr.noQuote")}</p>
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
      { id: "email", label: say("cr.emailSent"), render: () => (
        <section className={s.email} aria-label={say("cr.emailAs")}>
          <span className={s.meta}>{say("cr.to", { to: email.to })}</span>
          <span className={s.meta}>{say("cr.subject",
            { subject: email.subject })}</span>
          <pre>{email.body}</pre>
          <p className={s.note}>{data.pro.note}</p>
        </section>) },
    ]} />
    </>
  );
}
