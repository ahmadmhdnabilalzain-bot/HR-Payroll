import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { LinkItem } from "../ui/RowLink";
import { PageHead } from "../ui/templates";
import { Card, IconChip, SectionHeader } from "../ui/kit";
import {
  CalendarCheck, CalendarDays, CircleAlert, Gift, Landmark, Laptop,
  ListChecks, MessageCircleQuestion, Plane, Settings, ShieldCheck,
  UserRound, Wallet, FileText, type LucideIcon,
} from "../ui/kit/icons";
import tpl from "../ui/templates/templates.module.css";
import { Footnote } from "../components/explain";
import { Walkthrough } from "./Walkthrough";
import m from "./mine.module.css";

interface HelpCard {
  id: string;
  icon: LucideIcon;
  title: MessageKey;
  steps: MessageKey[];
  href: string;
  go: MessageKey;
  /** Who it is for: everyone, or the HR side only. */
  hr?: boolean;
}

const CARDS: readonly HelpCard[] = [
  { id: "leave", icon: CalendarDays, title: "swProMeDocs.helpLeaveTitle",
    steps: [
      "swProMeDocs.helpLeaveS1",
      "swProMeDocs.helpLeaveS2",
      "swProMeDocs.helpLeaveS3"],
    href: hrefOf("me", "leave"), go: "swProMeDocs.helpLeaveGo" },
  { id: "payslip", icon: Wallet, title: "swProMeDocs.helpPayslipTitle",
    steps: [
      "swProMeDocs.helpPayslipS1",
      "swProMeDocs.helpPayslipS2"],
    href: hrefOf("me", "payslips"), go: "swProMeDocs.helpPayslipGo" },
  { id: "change", icon: UserRound, title: "swProMeDocs.helpChangeTitle",
    steps: [
      "swProMeDocs.helpChangeS1",
      "swProMeDocs.helpChangeS2",
      "swProMeDocs.helpChangeS3"],
    href: hrefOf("me", "change-details"), go: "swProMeDocs.helpChangeGo" },
  { id: "letter", icon: FileText, title: "swProMeDocs.helpLetterTitle",
    steps: [
      "swProMeDocs.helpLetterS1",
      "swProMeDocs.helpLetterS2",
      "swProMeDocs.helpLetterS3"],
    href: hrefOf("me", "hr-requests"), go: "swProMeDocs.helpLetterGo" },
  { id: "ask", icon: MessageCircleQuestion,
    title: "swProMeDocs.helpAskTitle",
    steps: [
      "swProMeDocs.helpAskS1",
      "swProMeDocs.helpAskS2"],
    href: hrefOf("me", "hr-requests"), go: "swProMeDocs.helpAskGo" },
  { id: "access", icon: ShieldCheck, title: "swProMeDocs.helpAccessTitle",
    steps: [
      "swProMeDocs.helpAccessS1",
      "swProMeDocs.helpAccessS2"],
    href: hrefOf("me", "access-request"), go: "swProMeDocs.helpAccessGo" },
  { id: "calendar", icon: CalendarCheck,
    title: "swProMeDocs.helpCalendarTitle",
    steps: [
      "swProMeDocs.helpCalendarS1",
      "swProMeDocs.helpCalendarS2"],
    href: hrefOf("me", "calendar"), go: "swProMeDocs.helpCalendarGo" },
  { id: "incident", icon: CircleAlert,
    title: "swProMeDocs.helpIncidentTitle",
    steps: [
      "swProMeDocs.helpIncidentS1",
      "swProMeDocs.helpIncidentS2",
      "swProMeDocs.helpIncidentS3"],
    href: hrefOf("me", "report-incident"), go: "swProMeDocs.helpIncidentGo" },
  { id: "run", icon: Landmark, title: "swProMeDocs.helpRunTitle", hr: true,
    steps: [
      "swProMeDocs.helpRunS1",
      "swProMeDocs.helpRunS2",
      "swProMeDocs.helpRunS3"],
    href: hrefOf("pay-run", "review"), go: "swProMeDocs.helpRunGo" },
  { id: "holidays", icon: Plane, title: "swProMeDocs.helpHolidaysTitle",
    hr: true,
    steps: [
      "swProMeDocs.helpHolidaysS1",
      "swProMeDocs.helpHolidaysS2",
      "swProMeDocs.helpHolidaysS3"],
    href: hrefOf("setup", "structure", "holidays"),
      go: "swProMeDocs.helpHolidaysGo" },
  { id: "compoff", icon: Gift, title: "swProMeDocs.helpCompoffTitle",
    hr: true,
    steps: [
      "swProMeDocs.helpCompoffS1",
      "swProMeDocs.helpCompoffS2",
      "swProMeDocs.helpCompoffS3"],
    href: hrefOf("time-off", "more", "comp-off"),
      go: "swProMeDocs.helpCompoffGo" },
  { id: "tickets", icon: Laptop, title: "swProMeDocs.helpTicketsTitle",
    hr: true,
    steps: [
      "swProMeDocs.helpTicketsS1",
      "swProMeDocs.helpTicketsS2",
      "swProMeDocs.helpTicketsS3"],
    href: hrefOf("people", "requests", "helpdesk"),
      go: "swProMeDocs.helpTicketsGo" },
  { id: "changes", icon: ListChecks, title: "swProMeDocs.helpChangesTitle",
    hr: true,
    steps: [
      "swProMeDocs.helpChangesS1",
      "swProMeDocs.helpChangesS2",
      "swProMeDocs.helpChangesS3"],
    href: hrefOf("people", "requests", "changes"),
      go: "swProMeDocs.helpChangesGo" },
  { id: "reset", icon: Settings, title: "swProMeDocs.helpResetTitle",
    hr: true,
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
      <div className={m.stack}>
        <label className={m.field}>
          <span>{t("swProMeDocs.helpSearch")}</span>
          <input type="search" className={m.search} value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("swProMeDocs.helpSearchHint")} />
        </label>
        <p className={m.muted} role="status">
          {t("swProMeDocs.helpShown", { shown: shown.length })}
        </p>
        {shown.length === 0 ? (
          <p className={m.muted}>{t("swProMeDocs.helpNone")}</p>
        ) : (
          <div className={m.cards}>
            {shown.map((c) => (
              <Card as="article" key={c.id} container pad="md">
                <div className={m.helpHead}>
                  <IconChip icon={c.icon} size={36} />
                  <SectionHeader level={2} title={t(c.title)} />
                </div>
                <ol className={m.helpSteps}>
                  {c.steps.map((x) => (
                    <LinkItem key={x} href={c.href}>{t(x)}</LinkItem>
                  ))}
                </ol>
                <Walkthrough title={t(c.title)}
                  steps={c.steps.map((x) => t(x))} href={c.href}
                  go={t(c.go)} />
                <a className={m.go} href={c.href}>{t(c.go)}</a>
              </Card>
            ))}
          </div>
        )}
      </div>
      <Footnote />
    </div>
  );
}
