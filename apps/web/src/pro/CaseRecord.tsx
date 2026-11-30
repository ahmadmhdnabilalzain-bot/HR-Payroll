import { seatOf } from "../nav/seats";
import { DropBar } from "../docread/DropDocument";
import { isHr } from "../people/expiry/model";
import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import { dayText } from "../people/words";
import { NotFound } from "../people/papers/Outside";
import { DownloadPdf } from "../pdf";
import b from "../ui/button.module.css";
import { useMaskText } from "../ui/mask";
import { Money } from "../ui/Money";
import { RecordTabs, type StatusTone } from "../ui/templates";
import { useToast } from "../ui/Toast";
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

/** What happens next, in one sentence. */
function nextOf(c: CaseView, hr: boolean, t: T): string {
  if (!hr) return t("swProMeDocs.proNextHr");
  if (c.quotes.some((q) => q.decision === null)) {
    return t("swProMeDocs.proNextQuote");
  }
  if (c.requests.some((r) => r.answer === null)) {
    return t("swProMeDocs.proNextAsked");
  }
  switch (c.status) {
    case "shared": return t("swProMeDocs.proNextShared");
    case "seen": return t("swProMeDocs.proNextSeen");
    case "quoted": return t("swProMeDocs.proNextQuoted");
    case "signed-off": return t("swProMeDocs.proNextSignedOff");
    case "in-progress": return t("swProMeDocs.proNextInProgress");
    case "returned": return t("swProMeDocs.proNextReturned");
    case "closed": return t("swProMeDocs.proNextClosed");
  }
}

const TONE: Record<string, StatusTone> = { closed: "done",
  returned: "ok", shared: "neutral" };

/** One request: a reply drafted from the data; HR sends or declines. */
function RequestRow(p: { c: CaseView; r: RequestView; hr: boolean }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const mask = useMaskText();
  const draft = draftReply(data, p.c, p.r);
  const [text, setText] = useState(draft.text);
  const me = data.employee(personFor(data, state.role)).name.en;
  const answer = (outcome: "sent" | "declined"): void => {
    dispatch({ type: "pro-answer", answer: { requestId: p.r.id, outcome,
      by: personFor(data, state.role), role: state.role,
      on: data.expiry.asOf, note: text.trim() === "" ? me : text.trim(),
      fileName: outcome === "sent" ? draft.fileName : null } });
    toast.show(outcome === "sent" ? t("swProMeDocs.proReplySent")
      : t("swProMeDocs.proRequestDeclined"),
        () => dispatch({ type: "pro-unanswer",
      requestId: p.r.id }));
  };
  const word = p.r.kind === "authorisation-letter"
    ? t("swProMeDocs.proSendLetter")
    : p.r.kind === "missing-document" ? t("swProMeDocs.proSendDocument")
      : t("swProMeDocs.proSendReply");
  return (
    <li>
      <div className={s.block}>
        <strong>{data.pro.askWord[p.r.kind]}</strong>
        <span className={s.meta}>{mask(p.r.detail)} ·{" "}
          {dayText(p.r.on, "en")}
        </span>
        {p.r.answer !== null ? (
          <span className={s.meta}>{p.r.answer.outcome === "sent"
            ? t("swProMeDocs.proAnswered")
              : t("swProMeDocs.proDeclined")}: {mask(p.r.answer.note)}
            {p.r.answer.fileName !== null
              ? ` (${p.r.answer.fileName})` : ""}</span>
        ) : p.hr ? (
          <>
            <div className={s.field}>
              <label htmlFor={`reply-${p.r.id}`}>
                {t("swProMeDocs.proReplyLabel")}</label>
              <textarea id={`reply-${p.r.id}`} value={text}
                onChange={(e) => setText(e.target.value)} />
            </div>
            {draft.fileName !== null && <span className={s.chip}>
              {draft.fileName}</span>}
            <span className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => answer("sent")}>{word}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => answer("declined")}>
                {t("swProMeDocs.proDecline")}</button>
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
  const toast = useToast();
  const mask = useMaskText();
  const { t } = useLocale();
  const [reason, setReason] = useState("");
  const q = p.q;
  const decide = (outcome: "signed-off" | "declined"): void => {
    dispatch({ type: "pro-decide", decision: { quoteId: q.id, outcome,
      by: personFor(data, state.role), role: state.role,
      on: data.expiry.asOf, reason: reason.trim() } });
    toast.show(outcome === "signed-off"
      ? t("swProMeDocs.proQuoteSignedToast")
      : t("swProMeDocs.proQuoteDeclinedToast"),
        () => dispatch({ type: "pro-undecide",
      quoteId: q.id }));
  };
  const kindWord = q.kind === "quotation"
    ? t("swProMeDocs.proKindQuotation") : t("swProMeDocs.proKindInvoice");
  return (
    <li>
      <div className={s.block}>
        <strong>{kindWord}, <Money value={q.total} /></strong>
        <Facts items={data.pro.feeKinds.map((k): [string, React.ReactNode] =>
          [data.pro.feeWord[k], <Money key={k} value={q.fees[k]} />])
          .concat([[t("swProMeDocs.proWhatCovers"), mask(q.description)],
            [t("swProMeDocs.proValidUntil"), dayText(q.validUntil, "en")],
            [t("swProMeDocs.proFile"), `${q.fileName} (${q.fileSize})`]])} />
        {q.flags.map((f) => <p key={f} className={s.flag}>{f}</p>)}
        {q.decision === null && p.hr && (
          <>
            <div className={s.field}>
              <label htmlFor={`why-${q.id}`}>
                {t("swProMeDocs.proDeclineReason")}</label>
              <input id={`why-${q.id}`} value={reason}
                onChange={(e) => setReason(e.target.value)} />
            </div>
            <span className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => decide("signed-off")}>
                {t("swProMeDocs.proSignOffQuote")}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => decide("declined")}>
                {t("swProMeDocs.proDecline")}</button>
            </span>
          </>
        )}
        {q.decision !== null && (
          <span className={s.meta}>
            {t(q.decision.outcome === "signed-off"
              ? "swProMeDocs.proDecisionSigned"
              : "swProMeDocs.proDecisionDeclined",
            { name: data.employee(q.decision.by).name.en,
              date: dayText(q.decision.on, "en") })}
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
  const { t } = useLocale();
  const c = caseById(data, state, p.id);
  const hr = isHr(seatOf(state));
  if (c === undefined || c.row === undefined) {
    return <NotFound what="case" back={t("swProMeDocs.proListTitle")}
      href={caseHref()} />;
  }
  const pkg = buildPackage(data, c.row, { ref: c.case.ref,
    note: c.case.note, deadline: c.case.deadline });
  const base = location.href.split("#")[0] ?? "";
  const email = buildEmail(pkg, c.case.pro, `${base}${portalHash(
    c.case.token)}`, { name: data.employee(c.case.sharedBy).name.en,
    role: "HR" }, data.companyName.en);
  const sentFiles = c.requests.flatMap((r) => r.answer?.fileName ?? []);
  const close = (): void => {
    dispatch({ type: "pro-move", move: { caseId: c.case.id, step: "closed",
      by: "hr", who: data.employee(personFor(data, state.role)).name.en,
      on: data.expiry.asOf } });
    toast.show(t("swProMeDocs.proCaseClosed"),
      () => dispatch({ type: "pro-unmove",
      id: `pv-${state.nextPro}` }));
  };
  const waiting = c.quotes.filter((q) => q.decision === null).length +
    c.requests.filter((r) => r.answer === null).length;
  return (
    <>
    <DropBar target="pro-quote" subject={c.case.id}
      label={t("swProMeDocs.proAttachAria")} />
    <RecordTabs title={`${pkg.requestType}`} lede={`${pkg.holder}, ` +
      `${c.case.ref}`}
    back={{ label: t("swProMeDocs.proListTitle"), href: caseHref() }}
    status={{ word: data.pro.stepWord[c.status],
      tone: waiting > 0 ? "warn" : TONE[c.status] ?? "neutral" }}
    stats={[{ label: t("swProMeDocs.proStatPro"), value: c.case.pro.name },
      { label: t("swProMeDocs.proNeededBy"),
        value: dayText(c.case.deadline, "en") },
      { label: t("swProMeDocs.proThePaper"), value: pkg.paper.when }]}
    next={nextOf(c, hr, t)}
    actions={<>
      {hr && <a className={`${b.btn} ${b.secondary}`}
        href={portalHash(c.case.token)}>
        {t("swProMeDocs.proOpenAsPro")}</a>}
      {hr && c.status === "returned" && (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={close}>
          {t("swProMeDocs.proCloseCase")}</button>
      )}
    </>}
    history={c.history}
    tabs={[
      { id: "case", label: t("swProMeDocs.proTabCase"), render: () => (
        <div className={s.stack}>
          <Steps c={c} />
          {c.readyToPay !== null && (
            <p className={s.line}>
              <strong>{t("swProMeDocs.proReadyStrong")}</strong>{" "}
              {t("swProMeDocs.proReadyRest")}</p>
          )}
          <Facts items={[[t("swProMeDocs.proFactRequest"), pkg.requestType],
            [t("swProMeDocs.proFactPaper"),
              `${pkg.paper.kind}, ${pkg.paper.number}`],
            [t("swProMeDocs.proFactEnds"),
              dayText(pkg.paper.expiresOn, "en")],
            [t("swProMeDocs.proFactUrgency"), pkg.urgencyWord],
            [t("swProMeDocs.proFactSharedBy"),
              data.employee(c.case.sharedBy).name.en],
            [t("swProMeDocs.proFactNote"), c.case.note === ""
              ? t("swProMeDocs.proFactNone") : c.case.note]]} />
          <div className={s.block}>
            <h3>{t("swProMeDocs.proRemindersTitle")}</h3>
            <Reminders list={c.reminders} />
          </div>
          <p className={s.note}>{data.pro.note}</p>
        </div>) },
      { id: "docs", label: t("swProMeDocs.proTabDocs"), render: () => (
        <div className={s.stack}>
          <DocList docs={pkg.docs} sent={sentFiles} />
          <span className={s.row}>
            <DownloadPdf doc={() => caseDoc(pkg, c.case.pro.name)}
              menu={false} label={t("swProMeDocs.proDownloadSummary")} />
          </span>
        </div>) },
      { id: "thread", label: t("swProMeDocs.proTabComments",
        { n: c.messages.length }),
        render: () => <Thread c={c} as="hr" readOnly={!hr || c.closed}
          who={data.employee(personFor(data, state.role)).name.en} /> },
      { id: "requests", label: t("swProMeDocs.proTabRequests",
        { n: c.requests.length }),
        render: () => c.requests.length === 0
          ? <p className={s.meta}>{t("swProMeDocs.proNoRequest")}</p>
          : <ul className={s.list}>{c.requests.map((r) =>
            <RequestRow key={r.id} c={c} r={r} hr={hr} />)}</ul> },
      { id: "quote", label: t("swProMeDocs.proTabQuotation",
        { n: c.quotes.length }),
        render: () => c.quotes.length === 0
          ? <p className={s.meta}>{t("swProMeDocs.proNoQuote")}</p>
          : <ul className={s.list}>{c.quotes.map((q) =>
            <QuoteRow key={q.id} q={q} hr={hr} />)}</ul> },
      { id: "email", label: t("swProMeDocs.proTabEmail"), render: () => (
        <section className={s.email}
          aria-label={t("swProMeDocs.proEmailAria")}>
          <span className={s.meta}>
            {t("swProMeDocs.proEmailTo", { to: email.to })}</span>
          <span className={s.meta}>
            {t("swProMeDocs.proEmailSubject", { subject: email.subject })}
          </span>
          <pre>{email.body}</pre>
          <p className={s.note}>{data.pro.note}</p>
        </section>) },
    ]} />
    </>
  );
}
