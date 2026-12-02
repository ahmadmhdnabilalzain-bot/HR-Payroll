import { useState } from "react";
import b from "../ui/button.module.css";
import { Card, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit";
import { Face, Figures, Page, Panel } from "./bits";
import { useRowLink } from "../ui/RowLink";
import {
  dueCounts, filterRenewals, renewalRows, type RenewalRow, type Window,
} from "./renewal-view";
import type { Crm } from "./useCrm";
import s from "./crm-renewals.module.css";

const WINDOWS: Window[] = ["all", "overdue", "30", "60", "90"];
const WORD = { all: "ren.f.all", overdue: "ren.f.overdue",
  "30": "ren.f.d30", "60": "ren.f.d60", "90": "ren.f.d90" } as const;

/** Due for renewal: every renewal, the rule in force, row actions. */
export function RenewalList(p: { crm: Crm }) {
  const { crm } = p;
  const { say } = crm;
  const rows = renewalRows(crm);
  const [win, setWin] = useState<Window>("all");
  const [owner, setOwner] = useState("");
  const [state, setState] = useState("");
  const shown = filterRenewals(rows, { window: win, owner, state });
  const n = dueCounts(rows);
  const rule = crm.tpl.renewal;
  const owners = [...new Set(rows.map((x) => x.r.owner))];
  const kinds = rule.attachKinds.map((k) => kindLabel(crm, k));
  return (
    <Page title={say("ren.title")}>
      <p className={s.muted}>{say("ren.sub")}</p>
      <Panel title={say("ren.rule.title")}>
        <div className={s.rule}>
          <p>{rule.enabled ? say("ren.rule.text", { days:
            rule.remindDaysBefore, owner: say(
              `ren.owner.${rule.ownerRole}`) }) : say("ren.rule.off")}</p>
          {kinds.length > 0 && <p>{say("ren.attach",
            { kinds: kinds.join(", ") })}</p>}
          {crm.canManage
            ? <a className={s.link} href="#/crm/templates">
              {say("ren.rule.edit")}</a>
            : <p className={s.muted}>{say("ren.rule.fixed")}</p>}
        </div>
      </Panel>
      <Figures items={([["ren.count.open", n.open],
        ["ren.count.overdue", n.overdue], ["ren.count.d30", n.d30],
        ["ren.count.d60", n.d60], ["ren.count.d90", n.d90]] as const)
        .map(([k, v]) => ({ key: k, label: say(k), value: v }))} />
      <div className={s.filters}>
        <label className={s.field}>{say("ren.f.window")}
          <select value={win}
            onChange={(e) => setWin(e.target.value as Window)}>
            {WINDOWS.map((w) => <option key={w} value={w}>
              {say(WORD[w])}</option>)}</select></label>
        <label className={s.field}>{say("ren.f.owner")}
          <select value={owner}
            onChange={(e) => setOwner(e.target.value)}>
            <option value="">{say("ren.f.anyowner")}</option>
            {owners.map((o) => <option key={o} value={o}>
              {crm.who(o)}</option>)}</select></label>
        <label className={s.field}>{say("ren.f.state")}
          <select value={state}
            onChange={(e) => setState(e.target.value)}>
            <option value="">{say("ren.f.anystate")}</option>
            {(["open", "renewed", "lost"] as const).map((v) => (
              <option key={v} value={v}>{say(`ren.state.${v}`)}</option>
            ))}</select></label>
      </div>
      {!crm.canWork && <p className={s.muted}>{say("ren.read")}</p>}
      {shown.length === 0
        ? <p className={s.muted}>{say(rows.length === 0 ? "ren.empty"
          : "ren.empty.filter")}</p>
        : <Card as="section" pad="none" ariaLabel={say("ren.title")}>
          <ul className={s.list}>{shown.map((x) => (
            <Row key={x.r.id} crm={crm} x={x} />))}</ul>
        </Card>}
    </Page>
  );
}

function kindLabel(crm: Crm, id: string): string {
  const k = crm.tpl.attachmentKinds.find((a) => a.id === id);
  return k === undefined ? id : crm.label(k.label);
}

const STATUS_TONE: Record<RenewalRow["status"], KitTone> = {
  "not-due": "neutral", reminder: "info", due: "attention",
  overdue: "critical", closed: "neutral" };

function daysWords(crm: Crm, x: RenewalRow): string {
  const { say } = crm;
  if (x.days === 0) return say("ren.days.today");
  if (x.days > 0) return x.days === 1 ? say("ren.days.to1")
    : say("ren.days.to", { n: x.days });
  return x.days === -1 ? say("ren.days.late1")
    : say("ren.days.late", { n: -x.days });
}

function Row(p: { crm: Crm; x: RenewalRow }) {
  const { crm, x } = p;
  const { say, me, today } = crm;
  const href = `#/crm/opportunities/${x.r.oppId}`;
  const link = useRowLink({ href,
    label: say("ren.open.opp", { name: x.opp?.name ?? "" }) });
  const open = x.r.state === "open";
  const noun = crm.word("renewal");
  const list = (ks: string[]): string =>
    ks.map((k) => kindLabel(crm, k)).join(", ");
  return (
    <li {...link} className={`${s.row} ${link.className}`}>
      <div className={s.head}>
        <Face id={x.r.owner} name={crm.who(x.r.owner)} />
        <span className={s.name}>{x.opp?.name ?? x.r.oppId}</span>
        <StatusChip tone={STATUS_TONE[x.status]}>
          {say(`ren.st.${x.status}`)}</StatusChip>
      </div>
      <dl className={s.facts}>
        <div><dt>{say("ren.col.company")}</dt><dd>{x.company}</dd></div>
        <div><dt>{say("ren.col.due")}</dt>
          <dd>{crm.day(x.r.dueOn)}</dd></div>
        <div><dt>{say("ren.col.remind")}</dt>
          <dd>{crm.day(x.r.remindOn)}</dd></div>
        <div><dt>{say("ren.col.days")}</dt>
          <dd>{open ? daysWords(crm, x) : say(
            `ren.state.${x.r.state}`)}</dd></div>
        <div><dt>{say("ren.col.owner")}</dt>
          <dd>{crm.who(x.r.owner)}</dd></div>
        <div><dt>{noun}</dt><dd>{say(`ren.state.${x.r.state}`)}</dd></div>
      </dl>
      {crm.tpl.renewal.attachKinds.length > 0 && (
        <p className={s.muted}>
          {x.held.length > 0 && say("ren.attach.held",
            { kinds: list(x.held) })}
          {x.held.length > 0 && x.missing.length > 0 && " "}
          {x.missing.length > 0 && say("ren.attach.missing",
            { kinds: list(x.missing) })}{" "}
          <a href={href}>{say("ren.attach.open")}</a></p>)}
      <div className={s.acts}>
        {crm.canWork && open && x.r.renewalOppId === null && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => crm.act({ type: "crm-renewal-start",
              id: x.r.id, by: me, on: today })}>
            {say("ren.start", { noun: noun.toLowerCase() })}</button>)}
        {x.r.renewalOppId !== null && (
          <a className={s.link}
            href={`#/crm/opportunities/${x.r.renewalOppId}`}>
            {say("ren.started")}</a>)}
        {crm.canWork && open && (<>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => crm.act({ type: "crm-renewal-close",
              id: x.r.id, verdict: "renewed", by: me, on: today })}>
            {say("ren.renewed")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => crm.act({ type: "crm-renewal-close",
              id: x.r.id, verdict: "lost", by: me, on: today })}>
            {say("ren.lost")}</button></>)}
      </div>
    </li>
  );
}
