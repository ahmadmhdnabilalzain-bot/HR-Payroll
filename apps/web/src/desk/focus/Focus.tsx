import { useMemo, useState } from "react";
import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { Card, SectionHeader, StatTile, StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit";
import { CalendarDays, Clock, HandCoins, Target } from "../../ui/kit/icons";
import type { LucideIcon } from "../../ui/kit/icons";
import { Empty } from "../../ui/templates/Empty";
import { useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { PortNote } from "../PortNote";
import { Basis, Page, useDo } from "../ui";
import s from "./Focus.module.css";
import { Blocks } from "./Blocks";
import { demoCalendar } from "./demo-adapter";
import { focusDoc } from "./doc";
import {
  IDEA, picture, seesCost, seesTeams, whyOf, type FigureId, type Proposal,
} from "./model";
import { Rates, Teams } from "./Teams";
import { WhyButton, WhyDrawer, type Open } from "./Why";
import { useWords, type Say } from "./words";

/**
 * `#/desk/focus`: the next fourteen days of the company calendar
 * against the focus blocks people set for themselves. A meeting that
 * cuts across one is a suggestion to its organiser, booked as a task;
 * nothing is declined, and no person is ranked. HR and the General
 * manager also see an estimate of what the meetings cost.
 */
export function Focus(p: { rest: string[] }) {
  const c = useDeskLite();
  const say = useWords();
  const { lang, t } = useLocale();
  const port = useMemo(() => demoCalendar(c.s.meetings.items, c.asOf),
    [c.s.meetings.items, c.asOf]);
  const pic = picture(c, port);
  const [open, setOpen] = useState<Open | null>(null);
  const day = (iso: string): string => formatDate(iso, lang);
  const cost = seesCost(c.viewer);
  const ref = p.rest[0];
  const pending = pic.proposals.filter((x) => x.state === "open");
  const shown = ref === undefined ? pic.proposals
    : pic.proposals.filter((x) => x.event.ref === ref);
  // Each figure carries a "Why" button, a control, so it is not static.
  const fig = (id: FigureId, label: string, icon: LucideIcon) => (
    <StatTile flat key={id} icon={icon} informational={false}
      label={label} value={(
        <span className={s.figure}>
          <span>{id === "cost" ? pic.totalCost === null
            ? say("f.notComputed") : <Money value={pic.totalCost} size="md" />
            : id === "events" ? pic.events.length : id === "cuts"
              ? pic.proposals.length : pic.proposals.reduce((n, x) =>
                n + x.minutes, 0)}</span>
          <WhyButton say={say} fig={label} onOpen={() => setOpen({ fig:
            label, lines: whyOf(id, pic, day) })} />
        </span>)} />
  );
  return (
    <Page id="focus" title={say("t.title")} lede={say("t.lede")}
      state={pending.length > 0 ? { word: say("t.stateSome",
        { n: pending.length }), tone: "warning" }
        : { word: t("swW2F.landingOnTrack"), tone: "success" }}
      {...(ref === undefined ? {} : { back: { label: say("t.title"),
        href: hrefOf("desk", "focus") } })}
      actions={seesTeams(c.viewer) ? <DownloadDoc filename="calendar-focus"
        doc={() => focusDoc(pic, cost, c.asOf, lang)} /> : null}>
      <div className={s.figures}>
        {fig("events", say("f.events", { days: 14 }), CalendarDays)}
        {fig("cuts", say("f.cuts"), Target)}
        {fig("minutes", say("f.minutes"), Clock)}
        {cost && fig("cost", say("f.cost"), HandCoins)}
      </div>
      <Card as="section" labelledBy="focus-prop">
        <SectionHeader id="focus-prop" title={say("s.proposals")} />
        {shown.length === 0 ? (
          <Empty compact title={say("p.emptyTitle")}
            why={say("p.emptyWhy")} />
        ) : (
          <ul className={s.list} aria-label={say("s.proposals")}>
            {shown.map((x) => (
              <ProposalCard key={x.event.ref} x={x} say={say} day={day} />))}
          </ul>)}
      </Card>
      {seesTeams(c.viewer) && <Teams pic={pic} cost={cost} />}
      <Blocks c={c} />
      {cost && <Rates pic={pic} />}
      <PortNote adapter={port.info} />
      <Basis>{say("basis")}</Basis>
      <WhyDrawer say={say} open={open} onClose={() => setOpen(null)} />
    </Page>
  );
}

function ProposalCard(p: { x: Proposal; say: Say; day(iso: string): string }) {
  const { x, say } = p;
  const c = useDeskLite();
  const act = useDo();
  const { lang } = useLocale();
  const e = x.event;
  const when = say("p.when", { date: p.day(e.date), start: e.start,
    end: e.end });
  const teams = [...new Set(x.cuts.map((k) => c.person(k.personId)
    ?.department[lang] ?? ""))].sort().join(", ");
  const tone: KitTone = x.state === "open" ? "attention"
    : x.state === "asked" ? "info" : "positive";
  const ask = (): void => { act.book({
    title: say("p.taskTitle", { date: p.day(e.date), start: e.start }),
    assigneeId: e.organiserId, dueDate: c.asOf,
    note: say("p.taskNote", { date: p.day(e.date), start: e.start,
      end: e.end, n: x.cuts.length, min: x.minutes }) },
  { idea: IDEA, kind: "focus-ask", ref: e.ref }, say("p.saidAsk")); };
  return (
    <Card as="li" variant="flat" container>
      <SectionHeader level={3} title={(
        <a href={itemHref("desk", deskItemId("focus", e.ref))}>{when}</a>)}
        action={<StatusChip tone={tone}>{say(x.state === "open"
          ? "p.stOpen" : x.state === "asked" ? "p.stAsked"
            : "p.stKept")}</StatusChip>} />
      <p className={s.meta}>{say("p.cut", { n: x.cuts.length,
        min: x.minutes })} {say("p.teams", { list: teams })}</p>
      <p className={s.meta}>{x.mine ? say("p.you") : say("p.organiser",
        { name: c.name(e.organiserId) })}</p>
      {x.state === "open" && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.log({ idea: IDEA, kind: "focus-keep",
              ref: e.ref }, say("p.saidKeep"))}>{say("p.keep")}</button>
          {!x.mine && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={ask}>{say("p.ask")}</button>)}
        </div>)}
    </Card>
  );
}
