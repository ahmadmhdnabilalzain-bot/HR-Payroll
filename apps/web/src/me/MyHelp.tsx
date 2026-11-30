import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { LinkItem } from "../ui/RowLink";
import { PageHead } from "../ui/templates";
import s from "../people/requests/requests.module.css";
import tpl from "../ui/templates/templates.module.css";
import { Footnote } from "../components/explain";
import { Walkthrough } from "./Walkthrough";

interface Card {
  id: string;
  title: MessageKey;
  steps: MessageKey[];
  href: string;
  go: MessageKey;
  /** Who it is for: everyone, or the HR side only. */
  hr?: boolean;
}

const CARDS: readonly Card[] = [
  { id: "leave", title: "swProMeDocs.helpLeaveTitle",
    steps: [
      "swProMeDocs.helpLeaveS1",
      "swProMeDocs.helpLeaveS2",
      "swProMeDocs.helpLeaveS3"],
    href: hrefOf("me", "leave"), go: "swProMeDocs.helpLeaveGo" },
  { id: "payslip", title: "swProMeDocs.helpPayslipTitle",
    steps: [
      "swProMeDocs.helpPayslipS1",
      "swProMeDocs.helpPayslipS2"],
    href: hrefOf("me", "payslips"), go: "swProMeDocs.helpPayslipGo" },
  { id: "change", title: "swProMeDocs.helpChangeTitle",
    steps: [
      "swProMeDocs.helpChangeS1",
      "swProMeDocs.helpChangeS2",
      "swProMeDocs.helpChangeS3"],
    href: hrefOf("me", "change-details"), go: "swProMeDocs.helpChangeGo" },
  { id: "letter", title: "swProMeDocs.helpLetterTitle",
    steps: [
      "swProMeDocs.helpLetterS1",
      "swProMeDocs.helpLetterS2",
      "swProMeDocs.helpLetterS3"],
    href: hrefOf("me", "hr-requests"), go: "swProMeDocs.helpLetterGo" },
  { id: "ask", title: "swProMeDocs.helpAskTitle",
    steps: [
      "swProMeDocs.helpAskS1",
      "swProMeDocs.helpAskS2"],
    href: hrefOf("me", "hr-requests"), go: "swProMeDocs.helpAskGo" },
  { id: "access", title: "swProMeDocs.helpAccessTitle",
    steps: [
      "swProMeDocs.helpAccessS1",
      "swProMeDocs.helpAccessS2"],
    href: hrefOf("me", "access-request"), go: "swProMeDocs.helpAccessGo" },
  { id: "calendar", title: "swProMeDocs.helpCalendarTitle",
    steps: [
      "swProMeDocs.helpCalendarS1",
      "swProMeDocs.helpCalendarS2"],
    href: hrefOf("me", "calendar"), go: "swProMeDocs.helpCalendarGo" },
  { id: "incident", title: "swProMeDocs.helpIncidentTitle",
    steps: [
      "swProMeDocs.helpIncidentS1",
      "swProMeDocs.helpIncidentS2",
      "swProMeDocs.helpIncidentS3"],
    href: hrefOf("me", "report-incident"), go: "swProMeDocs.helpIncidentGo" },
  { id: "run", title: "swProMeDocs.helpRunTitle", hr: true,
    steps: [
      "swProMeDocs.helpRunS1",
      "swProMeDocs.helpRunS2",
      "swProMeDocs.helpRunS3"],
    href: hrefOf("pay-run", "review"), go: "swProMeDocs.helpRunGo" },
  { id: "holidays", title: "swProMeDocs.helpHolidaysTitle", hr: true,
    steps: [
      "swProMeDocs.helpHolidaysS1",
      "swProMeDocs.helpHolidaysS2",
      "swProMeDocs.helpHolidaysS3"],
    href: hrefOf("setup", "structure", "holidays"),
      go: "swProMeDocs.helpHolidaysGo" },
  { id: "compoff", title: "swProMeDocs.helpCompoffTitle", hr: true,
    steps: [
      "swProMeDocs.helpCompoffS1",
      "swProMeDocs.helpCompoffS2",
      "swProMeDocs.helpCompoffS3"],
    href: hrefOf("time-off", "more", "comp-off"),
      go: "swProMeDocs.helpCompoffGo" },
  { id: "tickets", title: "swProMeDocs.helpTicketsTitle", hr: true,
    steps: [
      "swProMeDocs.helpTicketsS1",
      "swProMeDocs.helpTicketsS2",
      "swProMeDocs.helpTicketsS3"],
    href: hrefOf("people", "requests", "helpdesk"),
      go: "swProMeDocs.helpTicketsGo" },
  { id: "changes", title: "swProMeDocs.helpChangesTitle", hr: true,
    steps: [
      "swProMeDocs.helpChangesS1",
      "swProMeDocs.helpChangesS2",
      "swProMeDocs.helpChangesS3"],
    href: hrefOf("people", "requests", "changes"),
      go: "swProMeDocs.helpChangesGo" },
  { id: "reset", title: "swProMeDocs.helpResetTitle", hr: true,
    steps: [
      "swProMeDocs.helpResetS1",
      "swProMeDocs.helpResetS2",
      "swProMeDocs.helpResetS3"],
    href: hrefOf("people", "requests", "splits"),
      go: "swProMeDocs.helpResetGo" },
];

/** H12: the help centre: how-to cards, each with a walkthrough. */
export function MyHelp() {
  const { state } = useDemo();
  const { t } = useLocale();
  const [q, setQ] = useState("");
  const hrSide = state.role === "hr" || state.role === "gm";
  const shown = CARDS.filter((c) => (c.hr !== true || hrSide) &&
    `${t(c.title)} ${c.steps.map((x) => t(x)).join(" ")}`.toLowerCase()
      .includes(q.trim().toLowerCase()));
  return (
    <div className={tpl.page}>
      <PageHead title={t("swProMeDocs.helpPageTitle")}
        lede={t("swProMeDocs.helpLede")} />
      <div className={s.stack}>
        <label className={s.field}>
          <span>{t("swProMeDocs.helpSearch")}</span>
          <input type="search" className={s.search} value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("swProMeDocs.helpSearchHint")} />
        </label>
        <p className={s.muted} role="status">
          {t("swProMeDocs.helpShown", { shown: shown.length })}
        </p>
        {shown.length === 0 ? (
          <p className={s.muted}>{t("swProMeDocs.helpNone")}</p>
        ) : (
          <div className={s.cards}>
            {shown.map((c) => (
              <article key={c.id} className={s.card}>
                <h2>{t(c.title)}</h2>
                <ol>
                  {c.steps.map((x) => (
                    <LinkItem key={x} href={c.href}>{t(x)}</LinkItem>
                  ))}
                </ol>
                <Walkthrough title={t(c.title)}
                  steps={c.steps.map((x) => t(x))} href={c.href}
                  go={t(c.go)} />
                <a className={s.link} href={c.href}>{t(c.go)}</a>
              </article>
            ))}
          </div>
        )}
      </div>
      <Footnote />
    </div>
  );
}
