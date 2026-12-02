import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import {
  Card, SectionHeader, StatTile, StatusChip,
} from "../../ui/kit";
import { CheckCircle2, Clock, ListChecks, Users } from "../../ui/kit/icons";
import { Empty } from "../../ui/templates/Empty";
import { useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, useDo } from "../ui";
import { ipleakDoc } from "./doc";
import { DatesExplain, TotalsExplain } from "./Explain";
import { forViewer, handoverDue, IDEA, leaversOf, mayMark, totals,
  type Leaver, type Step } from "./model";
import { KEEP_DAYS, LOOKBACK_DAYS, type StepKind } from "./seed";
import { useWords, type Say } from "./words";
import css from "./ipleak.module.css";

const GROUPS: readonly StepKind[] = ["contract", "handover", "revoke",
  "devices", "rotate", "logcheck"];

/**
 * `#/desk/ip-leak`: for each leaver, a checklist for the company's own
 * systems: close access, check the access logs by hand, return devices,
 * hand over files, remind of the confidentiality terms, rotate shared
 * credentials. A person marks each step; the step is logged with the
 * date and can be undone. Nothing reads a personal account, a message,
 * a file or browsing, and no pay is read.
 */
export function Leavers(p: { rest: string[] }) {
  const c = useDeskLite();
  const { state } = useDemo();
  const say = useWords();
  const all = forViewer(leaversOf(c, state), c.viewer);
  const [id] = p.rest;
  const shown = id === undefined ? all
    : all.filter((x) => x.employeeId === id);
  const t = totals(all);
  const [dates, setDates] = useState<Leaver | null>(null);
  const [why, setWhy] = useState(false);
  return (
    <Page id="ip-leak" title={say("page.title")} lede={say("page.lede")}
      state={t.open > 0 ? { word: say("state.open", { n: t.open }),
        tone: t.late > 0 ? "warning" : "neutral" }
        : { word: say("state.done"), tone: "success" }}
      {...(id === undefined ? {} : { back: { label: say("page.title"),
        href: hrefOf("desk", "ip-leak") } })}
      actions={<DownloadDoc filename="leaver-checklist"
        doc={() => ipleakDoc(all, c.asOf)} />}>
      <Card variant="tinted" tone="attention" informational>
        <p role="note" className={css.note}>{say("warn")}</p>
      </Card>
      {c.viewer.role === "it" && <p className={css.meta}>{say("it.note")}</p>}
      <div className={css.totals}>
        <StatTile flat icon={Users} label={say("strip.leavers")}
          value={t.leavers} />
        <StatTile flat icon={ListChecks} label={say("strip.open")}
          value={t.open} />
        <StatTile flat icon={Clock} tone="attention"
          label={say("strip.late")} value={t.late} />
        <StatTile flat icon={CheckCircle2} tone="positive"
          label={say("strip.clear")} value={t.clear} />
      </div>
      <p><button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => setWhy(true)}>{say("btn.why")}</button></p>
      {shown.length === 0 ? (
        <Empty title={say("empty.title")}
          why={say("empty.why", { days: KEEP_DAYS })} compact />
      ) : (
        <ul className={css.list} aria-label={say("list.label")}>
          {shown.map((x) => <LeaverCard key={x.employeeId} x={x} say={say}
            onDates={() => setDates(x)} />)}
        </ul>)}
      <Basis>{say("basis")}</Basis>
      <TotalsExplain open={why} list={all} today={c.asOf}
        onClose={() => setWhy(false)} />
      <DatesExplain leaver={dates} today={c.asOf}
        onClose={() => setDates(null)} />
    </Page>
  );
}

function LeaverCard(p: { x: Leaver; say: Say; onDates(): void }) {
  const { x, say } = p;
  const c = useDeskLite();
  const act = useDo();
  const { lang } = useLocale();
  const day = (iso: string): string => formatDate(iso, lang);
  const office = c.viewer.role !== "it";
  const accessOpen = x.steps.filter((y) => y.kind === "revoke" &&
    y.done === null && !y.viaAccess);
  const mark = (y: Step, said: string) => act.log({ idea: IDEA,
    kind: "ip-step", ref: x.employeeId, data: { step: y.id } }, said);
  const tone = x.open === 0 ? "positive" : x.late > 0 ? "attention"
    : "neutral";
  return (
    <Card as="li" container>
      <SectionHeader
        title={office ? (
          <a href={itemHref("desk", deskItemId("ip-leak", x.employeeId))}>
            {x.name}</a>) : x.name}
        action={<StatusChip tone={tone}>{x.open === 0
          ? say("state.pill.done")
          : x.late > 0 ? say("state.pill.late", { n: x.late })
            : say("state.pill.open", { n: x.open })}</StatusChip>} />
      <p className={css.meta}>{say(x.stage === "leaving" ? "meta.last"
        : "meta.left", { role: x.role, on: day(x.lastDay) })}</p>
      {GROUPS.map((k) => {
        const rows = x.steps.filter((y) => y.kind === k);
        if (rows.length === 0) return null;
        return (
          <section key={k} className={css.group}
            aria-label={say(`group.${k}`, { days: LOOKBACK_DAYS })}>
            <h3 className={css.groupTitle}>{say(`group.${k}`,
              { days: LOOKBACK_DAYS })}</h3>
            <ul className={css.choices}>
              {rows.map((y) => (
                <StepRow key={y.id} y={y} say={say} day={day}
                  can={mayMark(c.viewer, y.kind)}
                  onMark={() => mark(y, say(y.kind === "logcheck"
                    ? "toast.checked" : "toast.done"))} />))}
            </ul>
          </section>);
      })}
      {x.equipment.length > 0 && (
        <p className={css.meta}>{say("equip", { list: x.equipment.map((a) =>
          `${a.tag} ${a.model.name}`).join("; ") })}</p>)}
      {office && x.contractHref !== null && (
        <p><a className={`${b.btn} ${b.quiet}`} href={x.contractHref}>
          {say(x.contractIsResignation ? "link.resign" : "link.file")}
        </a></p>)}
      <div className={css.actions}>
        {accessOpen.length > 0 && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.logMany(accessOpen.map((y) => ({ idea: IDEA,
              kind: "ip-step", ref: x.employeeId, data: { step: y.id } })),
            say("toast.all", { n: accessOpen.length }))}>
            {say("btn.all", { n: accessOpen.length })}</button>)}
        {office && x.handoverTask === null && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.book({ title: say("task.title",
              { name: x.name }), assigneeId: x.managerId === ""
              ? c.viewer.me : x.managerId,
            dueDate: handoverDue(x, c.asOf), note: say("task.note") },
            { idea: IDEA, kind: "ip-handover", ref: x.employeeId },
            say("toast.handover"))}>{say("btn.handover")}</button>)}
        {office && x.handoverTask !== null && (
          <StatusChip tone="info">{say("handover.booked")}</StatusChip>)}
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={p.onDates}>{say("btn.dates", { name: x.name })}</button>
      </div>
    </Card>
  );
}

function StepRow(p: { y: Step; say: Say; day(iso: string): string;
  can: boolean; onMark(): void }) {
  const { y, say } = p;
  const label = y.system === null ? say(`step.${y.kind}`)
    : say(`step.${y.kind}`, { system: say(`sys.${y.system.id}`) });
  const done = y.done !== null || y.viaAccess;
  return (
    <li className={css.stepRow}>
      <span className={css.stepText}>
        <span>{label}</span>
        <span className={css.stepMeta}>
          {y.system !== null && y.kind === "revoke" && (
            <>{say("step.owner", { who: say(`owner.${y.system.owner}`) })}
              {". "}</>)}
          {done ? (y.done !== null ? say("step.doneOn",
            { on: p.day(y.done.on) }) : say("step.viaAccess"))
            : say(y.late ? "step.late" : "step.due",
              { on: p.day(y.due) })}
        </span>
      </span>
      {done ? <StatusChip tone="positive">{say("state.pill.done")}
        </StatusChip> : p.can && (
        <button type="button"
          className={`${b.btn} ${b.quiet} ${css.markBtn}`}
          onClick={p.onMark}>{y.kind === "logcheck" && y.system !== null
          ? say("btn.checked", { system: say(`sys.${y.system.id}`) })
          : say("btn.mark", { step: label })}</button>)}
    </li>
  );
}
