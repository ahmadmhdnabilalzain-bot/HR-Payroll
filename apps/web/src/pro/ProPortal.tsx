import { useEffect, useRef, useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatMoney } from "../i18n/format";
import { dayText } from "../people/words";
import { DownloadPdf } from "../pdf";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import type { ViewProps } from "../views";
import { DocList, Facts, Steps, Thread } from "./Bits";
import { caseDoc } from "./casePdf";
import { useLocale } from "../i18n/LocaleProvider";
import { InvoicePortal } from "./InvoicePortal";
import {
  buildPackage,
  caseByToken,
  caseHref,
  type CaseView,
  invoiceToken,
  portalHash,
} from "./model";
import { useProWords } from "./words";
import { QuoteForm, RequestForm } from "./PortalForms";
import s from "./pro.module.css";
import { TheEmployer, theEmployer } from "../tenant/say";

/**
 * The PRO's page (`#/pro/<token>`): the link is the access, so it opens
 * without a sign-in and shows this one case only: no company navigation
 * and no other data (no pay, ever). A slim layout under the client's
 * letterhead name. Content is plain (no animation gates anything).
 */
export function ProPortal(p: ViewProps) {
  const { data, state, dispatch } = useDemo();
  const token = p.rest[0] ?? "";
  const { lang } = useLocale();
  const isInv = token.endsWith("-inv");
  const c = caseByToken(data, state, isInv ? token.slice(0, -4) : token,
    lang);
  const seen = useRef(false);
  const id = c?.case.id;
  const isSeen = c?.seenOn !== null;
  useEffect(() => {
    if (isInv || id === undefined || isSeen || seen.current) return;
    seen.current = true;
    dispatch({ type: "pro-seen", caseId: id, on: data.expiry.asOf });
  }, [isInv, id, isSeen, dispatch, data.expiry.asOf]);
  const back = c !== undefined && (state.role === "hr" ||
    state.role === "gm") ? caseHref(c.case.id) : hrefOf("home");
  return (
    <div className={s.portal}>
      <header className={s.portalBar}>
        <span className={s.letterhead}>
          <strong>{data.companyName.en}</strong>
          <span className={s.meta}>Case desk for external PROs</span>
        </span>
        <a className={`${b.btn} ${b.secondary}`} href={back}>
          Back to {theEmployer()} (demo)</a>
      </header>
      <main className={s.portalBody}>
        {c === undefined ? <NotOpen />
          : isInv ? <InvoicePortal c={c} token={token.slice(0, -4)} />
            : <Case c={c} token={token} />}
      </main>
    </div>
  );
}

function NotOpen() {
  return (
    <section className={s.section}>
      <h1>This link is not open here</h1>
      <p className={s.line}>This demo keeps cases in memory, so a link
        opened in a new tab or after a reload has nothing to show. Share
        the paper again from {theEmployer()}'s side, then use "Open as the PRO
        (demo)".</p>
      <p className={s.meta}>This link opens only one case. No company
        data is shown here.</p>
    </section>
  );
}

function Case(p: { c: CaseView; token: string }) {
  const { data, dispatch } = useDemo();
  const toast = useToast();
  const say = useProWords();
  const lang = useLocale().lang;
  const c = p.c;
  const m = c.money;
  if (c.row === undefined) return <NotOpen />;
  const pkg = buildPackage(data, c.row, { ref: c.case.ref,
    note: c.case.note, deadline: c.case.deadline });
  const day = (iso: string): string => dayText(iso, "en");
  const sent = c.requests.flatMap((r) => r.answer?.fileName === undefined
    || r.answer.fileName === null ? [] : [r.answer.fileName]);
  const move = (step: "in-progress" | "returned"): void => {
    dispatch({ type: "pro-move", move: { caseId: c.case.id, step,
      by: "pro", who: c.case.pro.name, on: data.expiry.asOf } });
    toast.show(step === "in-progress" ? "Marked In progress."
      : "Marked Documents returned.");
  };
  const asking = c.quotes.some((q) => q.decision === null);
  const open = !c.closed;
  return (
    <>
      <div className={s.block}>
        <span className={s.meta}>{c.case.ref} · {c.case.pro.name}</span>
        <h1>{pkg.requestType}: {pkg.holder}</h1>
        <p className={s.line}>{say("p.onlyCase")}</p>
        <Steps c={c} />
      </div>
      <section className={s.section} aria-label="Case package">
        <h2>The case</h2>
        <Facts items={[
          ["Paper", `${pkg.paper.kind}, ${pkg.paper.number}`],
          ["Issued", day(pkg.paper.issuedOn)],
          ["Ends", `${day(pkg.paper.expiresOn)} (${pkg.paper.when})`],
          ["Urgency", pkg.urgencyWord],
          ["Needed by", day(pkg.deadline)],
          ...(pkg.person === null ? [["Company", pkg.sponsor]]
            : [["Employee", pkg.person.name],
              ["Nationality", pkg.person.nationality],
              ["Job title", pkg.person.jobTitle],
              ["Passport number", pkg.person.passportNumber],
              ["Sponsor", pkg.person.sponsor],
              ["Contact", pkg.person.contact]]) as [string, string][],
          ...(c.case.note.trim() === "" ? []
            : [["Note from HR", c.case.note] as [string, string]]),
        ]} />
      </section>
      <section className={s.section} aria-label="Documents">
        <h2>Documents</h2>
        <DocList docs={pkg.docs} sent={sent} />
        <span className={s.row}>
          <DownloadPdf doc={() => caseDoc(pkg, c.case.pro.name)}
            menu={false} label="Download the case summary (PDF)" />
        </span>
      </section>
      <section className={s.section} aria-label="Progress">
        <h2>Your progress</h2>
        <span className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!open || c.moves.some((m) => m.step === "in-progress")}
            onClick={() => move("in-progress")}>Mark In progress</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!open || !c.moves.some((m) => m.step ===
              "in-progress") || c.moves.some((m) => m.step === "returned")}
            onClick={() => move("returned")}>Mark Documents returned
          </button>
        </span>
        <p className={s.meta}>In progress, then Documents returned. The
          bank closes the case.</p>
      </section>
      <section className={s.section} aria-label="Comments">
        <h2>Comments</h2>
        <Thread c={c} as="pro" who={c.case.pro.name} readOnly={!open} />
      </section>
      <section className={s.section} aria-label="Requests">
        <h2>Requests to {theEmployer()}</h2>
        {c.requests.length > 0 && (
          <ul className={s.list}>
            {c.requests.map((r) => (
              <li key={r.id}>
                <span>{data.pro.askWord[r.kind]}: {r.detail}</span>
                <span className={s.chip}>{r.answer === null ? "Waiting"
                  : r.answer.outcome === "sent" ? "Answered"
                    : "Declined"}</span>
                {r.answer !== null && (
                  <span className={s.meta}>{r.answer.note}
                    {r.answer.fileName !== null
                      ? ` (${r.answer.fileName})` : ""}</span>
                )}
              </li>
            ))}
          </ul>
        )}
        {open && <RequestForm c={c} docs={pkg.docs} />}
      </section>
      <section className={s.section} aria-label="Quotation or invoice">
        <h2>Your quotation or invoice</h2>
        {c.quotes.length === 0 && <p className={s.meta}>Nothing attached
          yet.</p>}
        <ul className={s.list}>
          {c.quotes.map((q) => (
            <li key={q.id}>
              <span>{q.kind === "quotation" ? "Quotation" : "Invoice"},
                {" "}{formatMoney(q.total, "en")} · {q.fileName}
                {" "}({q.fileSize})</span>
              <span className={s.chip}>{q.decision === null
                ? `Waiting for ${theEmployer()}`
                : q.decision.outcome === "declined" ? "Declined"
                  : q.id !== m.accepted?.id ? "Signed off"
                    : m.finance === null ? say("p.signed")
                      : say("p.accepted")}</span>
              {q.id === m.accepted?.id && m.finance === null &&
                m.hr !== null && <span className={s.meta}>
                {say("p.waitFin")}</span>}
              {q.id === m.accepted?.id && m.promisedBy !== null && (
                <span className={s.meta}>{say("p.promisedBy",
                  { day: dayText(m.promisedBy, lang) })}</span>
              )}
              {q.kind === "quotation" && q.days !== null && (
                <span className={s.meta}>{say("p.promised",
                  { n: q.days })}</span>
              )}
              {q.decision?.outcome === "declined" &&
                q.decision.reason !== "" && (
                <span className={s.meta}>{q.decision.reason}</span>
              )}
            </li>
          ))}
        </ul>
        {m.payment !== null && (
          <p className={s.line}>{say("p.paid", {
            day: dayText(m.payment.on, lang),
            how: m.payment.method === "cheque"
              ? say("pay.byCheque", { no: m.payment.chequeNo })
              : say("pay.byTransfer") })}</p>
        )}
        {m.accepted !== null && (m.invoiceReady
          ? <a className={`${b.btn} ${b.secondary}`}
            href={portalHash(invoiceToken(p.token))}>
            {say("p.invoiceLink")}</a>
          : <p className={s.meta}>{say("p.inv.locked")}</p>)}
        {m.declinedByFinance && (
          <p className={s.line} role="status">{say("p.finNo", {
            why: m.financeReason === "" ? say("p.finNoWhy")
              : m.financeReason })}</p>
        )}
        {open && !asking && (m.accepted === null || m.declinedByFinance) &&
          <QuoteForm c={c} />}
        {open && asking && <p className={s.meta}>{TheEmployer()} is looking at
          your last document. You can attach another once it answers.
        </p>}
      </section>
      <p className={s.note}>{data.pro.note}</p>
    </>
  );
}
