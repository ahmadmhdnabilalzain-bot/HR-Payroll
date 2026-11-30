import { useEffect, useRef, useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatMoney } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { dayText } from "../people/words";
import { DownloadPdf } from "../pdf";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import type { ViewProps } from "../views";
import { DocList, Facts, Steps, Thread } from "./Bits";
import { caseDoc } from "./casePdf";
import {
  buildPackage,
  caseByToken,
  caseHref,
  type CaseView,
} from "./model";
import { QuoteForm, RequestForm } from "./PortalForms";
import s from "./pro.module.css";

/**
 * The PRO's page (`#/pro/<token>`): the link is the access, so it opens
 * without a sign-in and shows this one case only: no company navigation
 * and no other data (no pay, ever). A slim layout under the client's
 * letterhead name. Content is plain (no animation gates anything).
 */
export function ProPortal(p: ViewProps) {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const token = p.rest[0] ?? "";
  const c = caseByToken(data, state, token);
  const seen = useRef(false);
  const id = c?.case.id;
  const isSeen = c?.seenOn !== null;
  useEffect(() => {
    if (id === undefined || isSeen || seen.current) return;
    seen.current = true;
    dispatch({ type: "pro-seen", caseId: id, on: data.expiry.asOf });
  }, [id, isSeen, dispatch, data.expiry.asOf]);
  const back = c !== undefined && (state.role === "hr" ||
    state.role === "gm") ? caseHref(c.case.id) : hrefOf("home");
  return (
    <div className={s.portal}>
      <header className={s.portalBar}>
        <span className={s.letterhead}>
          <strong>{data.companyName.en}</strong>
          <span className={s.meta}>{t("swProMeDocs.proPortalDesk")}</span>
        </span>
        <a className={`${b.btn} ${b.secondary}`} href={back}>
          {t("swProMeDocs.proPortalBack")}</a>
      </header>
      <main className={s.portalBody}>
        {c === undefined ? <NotOpen /> : <Case c={c} />}
      </main>
    </div>
  );
}

function NotOpen() {
  const { t } = useLocale();
  return (
    <section className={s.section}>
      <h1>{t("swProMeDocs.proPortalNotOpenTitle")}</h1>
      <p className={s.line}>{t("swProMeDocs.proPortalNotOpenBody")}</p>
      <p className={s.meta}>{t("swProMeDocs.proPortalOnlyOne")}</p>
    </section>
  );
}

function Case(p: { c: CaseView }) {
  const { data, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const c = p.c;
  if (c.row === undefined) return <NotOpen />;
  const pkg = buildPackage(data, c.row, { ref: c.case.ref,
    note: c.case.note, deadline: c.case.deadline });
  const day = (iso: string): string => dayText(iso, "en");
  const sent = c.requests.flatMap((r) => r.answer?.fileName === undefined
    || r.answer.fileName === null ? [] : [r.answer.fileName]);
  const move = (step: "in-progress" | "returned"): void => {
    dispatch({ type: "pro-move", move: { caseId: c.case.id, step,
      by: "pro", who: c.case.pro.name, on: data.expiry.asOf } });
    toast.show(step === "in-progress"
      ? t("swProMeDocs.proPortalMarkedProgress")
      : t("swProMeDocs.proPortalMarkedReturned"));
  };
  const asking = c.quotes.some((q) => q.decision === null);
  const open = !c.closed;
  return (
    <>
      <div className={s.block}>
        <span className={s.meta}>{c.case.ref} · {c.case.pro.name}</span>
        <h1>{pkg.requestType}: {pkg.holder}</h1>
        <p className={s.line}>{t("swProMeDocs.proPortalOnlyThis")}</p>
        <Steps c={c} />
      </div>
      <section className={s.section}
        aria-label={t("swProMeDocs.proPortalPackageAria")}>
        <h2>{t("swProMeDocs.proPortalTheCase")}</h2>
        <Facts items={[
          [t("swProMeDocs.proFactPaper"),
            `${pkg.paper.kind}, ${pkg.paper.number}`],
          [t("swProMeDocs.proFactIssued"), day(pkg.paper.issuedOn)],
          [t("swProMeDocs.proFactEnds"),
            `${day(pkg.paper.expiresOn)} (${pkg.paper.when})`],
          [t("swProMeDocs.proFactUrgency"), pkg.urgencyWord],
          [t("swProMeDocs.proNeededBy"), day(pkg.deadline)],
          ...(pkg.person === null
            ? [[t("swProMeDocs.proFactCompany"), pkg.sponsor]]
            : [[t("swProMeDocs.proFactEmployee"), pkg.person.name],
              [t("swProMeDocs.proFactNationality"), pkg.person.nationality],
              [t("swProMeDocs.proFactJobTitle"), pkg.person.jobTitle],
              [t("swProMeDocs.proFactPassport"), pkg.person.passportNumber],
              [t("swProMeDocs.proFactSponsor"), pkg.person.sponsor],
              [t("swProMeDocs.proFactContact"), pkg.person.contact]]
          ) as [string, string][],
          ...(c.case.note.trim() === "" ? []
            : [[t("swProMeDocs.proFactNote"), c.case.note] as
              [string, string]]),
        ]} />
      </section>
      <section className={s.section} aria-label={t("swProMeDocs.docDocuments")}>
        <h2>{t("swProMeDocs.docDocuments")}</h2>
        <DocList docs={pkg.docs} sent={sent} />
        <span className={s.row}>
          <DownloadPdf doc={() => caseDoc(pkg, c.case.pro.name)}
            menu={false} label={t("swProMeDocs.proDownloadSummary")} />
        </span>
      </section>
      <section className={s.section}
        aria-label={t("swProMeDocs.proPortalProgressAria")}>
        <h2>{t("swProMeDocs.proPortalYourProgress")}</h2>
        <span className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!open || c.moves.some((m) => m.step === "in-progress")}
            onClick={() => move("in-progress")}>
            {t("swProMeDocs.proPortalMarkProgress")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!open || !c.moves.some((m) => m.step ===
              "in-progress") || c.moves.some((m) => m.step === "returned")}
            onClick={() => move("returned")}>
            {t("swProMeDocs.proPortalMarkReturned")}</button>
        </span>
        <p className={s.meta}>{t("swProMeDocs.proPortalProgressHint")}</p>
      </section>
      <section className={s.section}
        aria-label={t("swProMeDocs.proCommentsAria")}>
        <h2>{t("swProMeDocs.proCommentsAria")}</h2>
        <Thread c={c} as="pro" who={c.case.pro.name} readOnly={!open} />
      </section>
      <section className={s.section}
        aria-label={t("swProMeDocs.proPortalRequestsAria")}>
        <h2>{t("swProMeDocs.proPortalRequestsTo")}</h2>
        {c.requests.length > 0 && (
          <ul className={s.list}>
            {c.requests.map((r) => (
              <li key={r.id}>
                <span>{data.pro.askWord[r.kind]}: {r.detail}</span>
                <span className={s.chip}>{r.answer === null
                  ? t("swProMeDocs.proWaiting")
                  : r.answer.outcome === "sent"
                    ? t("swProMeDocs.proAnswered")
                    : t("swProMeDocs.proDeclined")}</span>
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
      <section className={s.section}
        aria-label={t("swProMeDocs.proPortalQuoteAria")}>
        <h2>{t("swProMeDocs.proPortalYourQuote")}</h2>
        {c.quotes.length === 0 && <p className={s.meta}>
          {t("swProMeDocs.proPortalNothing")}</p>}
        <ul className={s.list}>
          {c.quotes.map((q) => (
            <li key={q.id}>
              <span>{t("swProMeDocs.proPortalQuoteLine", {
                kind: q.kind === "quotation"
                  ? t("swProMeDocs.proKindQuotation")
                  : t("swProMeDocs.proKindInvoice"),
                amount: formatMoney(q.total, "en"), file: q.fileName,
                size: q.fileSize })}</span>
              <span className={s.chip}>{q.decision === null
                ? t("swProMeDocs.proPortalWaitingFor")
                : q.decision.outcome === "signed-off"
                  ? t("swProMeDocs.proSignedOff")
                  : t("swProMeDocs.proDeclined")}</span>
              {q.decision?.outcome === "declined" &&
                q.decision.reason !== "" && (
                <span className={s.meta}>{q.decision.reason}</span>
              )}
            </li>
          ))}
        </ul>
        {open && !asking && <QuoteForm c={c} />}
        {open && asking && <p className={s.meta}>
          {t("swProMeDocs.proPortalLooking")}</p>}
      </section>
      <p className={s.note}>{data.pro.note}</p>
    </>
  );
}
