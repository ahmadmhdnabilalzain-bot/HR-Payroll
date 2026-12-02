import { useEffect, useRef, useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { dayText } from "../people/words";
import { DownloadPdf } from "../pdf";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip, type KitTone } from "../ui/kit";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import type { ViewProps } from "../views";
import { DocList, Facts, Steps, Thread } from "./Bits";
import { caseDoc } from "./casePdf";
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
import { PageHeader } from "../ui/templates/PageHeader";
import { TheEmployer, theEmployer } from "../tenant/say";

type Quote = CaseView["quotes"][number];
type Say = ReturnType<typeof useProWords>;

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
  const say = useProWords();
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
          <span className={s.meta}>{say("pp.desk")}</span>
        </span>
        <a className={`${b.btn} ${b.secondary}`} href={back}>
          {say("pp.back", { who: theEmployer() })}</a>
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
  const say = useProWords();
  return (
    <Card as="section" informational className={s.section}>
      <PageHeader crumbs={[{ label: say("pp.desk") }]}
        title={say("pp.notOpen")}
        state={{ word: say("pp.st.notOpen"), tone: "warning" }} />
      <p className={s.line}>{say("pp.notOpenBody",
        { who: theEmployer() })}</p>
      <p className={s.meta}>{say("pp.onlyOne")}</p>
    </Card>
  );
}

/** The word and tone of a quotation or an invoice, as the PRO reads it. */
function quoteState(q: Quote, m: CaseView["money"], say: Say):
  { word: string; tone: KitTone } {
  if (q.decision === null) {
    return { word: say("pp.waitEmp", { who: theEmployer() }),
      tone: "attention" };
  }
  if (q.decision.outcome === "declined") {
    return { word: say("pp.declined"), tone: "critical" };
  }
  if (q.id !== m.accepted?.id) {
    return { word: say("pp.signedOff"), tone: "neutral" };
  }
  if (m.finance === null) return { word: say("p.signed"), tone: "info" };
  return { word: say("p.accepted"), tone: "positive" };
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
    toast.show(step === "in-progress" ? say("pp.markedIn")
      : say("pp.markedRet"));
  };
  const asking = c.quotes.some((q) => q.decision === null);
  const open = !c.closed;
  return (
    <>
      <Card informational className={s.block}>
        <span className={s.meta}>{c.case.ref} · {c.case.pro.name}</span>
        <PageHeader crumbs={[{ label: say("pp.desk") }]}
          title={`${pkg.requestType}: ${pkg.holder}`}
          state={{ word: say(c.closed ? "pp.st.closed" : "pp.st.open"),
            tone: c.closed ? "success" : "neutral" }} />
        <p className={s.line}>{say("p.onlyCase")}</p>
        <Steps c={c} />
      </Card>
      <Card as="section" informational className={s.section}
        ariaLabel={say("pp.pkg")}>
        <SectionHeader title={say("pp.theCase")} />
        <Facts items={[
          [say("f.paper"), `${pkg.paper.kind}, ${pkg.paper.number}`],
          [say("f.issued"), day(pkg.paper.issuedOn)],
          [say("f.ends"), `${day(pkg.paper.expiresOn)} (${pkg.paper.when})`],
          [say("f.urgency"), pkg.urgencyWord],
          [say("f.needed"), day(pkg.deadline)],
          ...(pkg.person === null ? [[say("f.company"), pkg.sponsor]]
            : [[say("f.employee"), pkg.person.name],
              [say("f.nation"), pkg.person.nationality],
              [say("f.job"), pkg.person.jobTitle],
              [say("f.passport"), pkg.person.passportNumber],
              [say("f.sponsor"), pkg.person.sponsor],
              [say("f.contact"), pkg.person.contact]]) as [string, string][],
          ...(c.case.note.trim() === "" ? []
            : [[say("f.note"), c.case.note] as [string, string]]),
        ]} />
      </Card>
      <Card as="section" className={s.section} ariaLabel={say("pp.docs")}>
        <SectionHeader title={say("pp.docs")} />
        <DocList docs={pkg.docs} sent={sent} />
        <span className={s.row}>
          <DownloadPdf doc={() => caseDoc(pkg, c.case.pro.name)}
            menu={false} label={say("pp.dlPdf")} />
        </span>
      </Card>
      <Card as="section" className={s.section}
        ariaLabel={say("pp.progress")}>
        <SectionHeader title={say("pp.yourProg")} />
        <span className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!open || c.moves.some((m) => m.step === "in-progress")}
            onClick={() => move("in-progress")}>{say("pp.markIn")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!open || !c.moves.some((m) => m.step ===
              "in-progress") || c.moves.some((m) => m.step === "returned")}
            onClick={() => move("returned")}>{say("pp.markRet")}
          </button>
        </span>
        <p className={s.meta}>{say("pp.progNote", { who: theEmployer() })}</p>
      </Card>
      <Card as="section" className={s.section}
        ariaLabel={say("bit.comments")}>
        <SectionHeader title={say("bit.comments")} />
        <Thread c={c} as="pro" who={c.case.pro.name} readOnly={!open} />
      </Card>
      <Card as="section" className={s.section}
        ariaLabel={say("pp.requests")}>
        <SectionHeader title={say("pp.reqTo", { who: theEmployer() })} />
        {c.requests.length > 0 && (
          <ul className={s.list}>
            {c.requests.map((r) => (
              <li key={r.id}>
                <span>{data.pro.askWord[r.kind]}: {r.detail}</span>
                <StatusChip tone={r.answer === null ? "neutral"
                  : r.answer.outcome === "sent" ? "positive" : "critical"}>
                  {r.answer === null ? say("pp.waiting")
                    : r.answer.outcome === "sent" ? say("pp.answered")
                      : say("pp.declined")}
                </StatusChip>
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
      </Card>
      <Card as="section" className={s.section} ariaLabel={say("pp.qiLabel")}>
        <SectionHeader title={say("pp.qiTitle")} />
        {c.quotes.length === 0 && <p className={s.meta}>
          {say("pp.noneYet")}</p>}
        <ul className={s.list}>
          {c.quotes.map((q) => {
            const st = quoteState(q, m, say);
            return (
              <li key={q.id}>
                <span>{q.kind === "quotation" ? say("pp.quotation")
                  : say("pp.invoice")},
                  {" "}<Money value={q.total} /> · {q.fileName}
                  {" "}({q.fileSize})</span>
                <StatusChip tone={st.tone}>{st.word}</StatusChip>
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
            );
          })}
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
        {open && asking && <p className={s.meta}>{say("pp.looking",
          { who: TheEmployer() })}</p>}
      </Card>
      <Card informational pad="sm">
        <p className={s.meta}>{data.pro.note}</p>
      </Card>
    </>
  );
}
