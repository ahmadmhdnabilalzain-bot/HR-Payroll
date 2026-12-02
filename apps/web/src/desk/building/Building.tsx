import { useState, type ReactNode } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Empty } from "../../ui/templates";
import {
  Card, SectionHeader, StatTile, StatusChip,
} from "../../ui/kit";
import {
  BarChart3, Building2, CalendarDays, ListChecks,
} from "../../ui/kit/icons";
import type { LucideIcon } from "../../ui/kit/icons";
import { useDeskLite } from "../ctx";
import { PortNote } from "../PortNote";
import { Basis, Page, useDo } from "../ui";
import s from "../desk.module.css";
import own from "./Building.module.css";
import { demoBuilding } from "./demo-adapter";
import { buildingDoc } from "./doc";
import { Explain, type Why } from "./Explain";
import { clampPct, closeTask, IDEA, MAX_PCT, MIN_DAYS, MIN_PCT, picture,
  tenths, toLookAt, type Picture, type ZoneRow } from "./model";
import { sayIn, useWords, type Say } from "./words";

/**
 * `#/desk/building`: per zone, the average and peak number of people,
 * the energy in kWh and the kWh per occupant-day, read through the
 * building port (counts and kWh only: no one is identified). A zone
 * used under the company's level on some weekdays is a proposal; a
 * person books a review as a task or leaves it. Nothing is closed.
 */
export function Building(_p: { rest: string[] }) {
  const c = useDeskLite();
  const { state } = useDemo();
  const say = useWords();
  const { lang } = useLocale();
  const [why, setWhy] = useState<Why | null>(null);
  const port = demoBuilding(c.asOf);
  const pic = picture(c, state, port);
  const label = port.label[lang];
  const open = toLookAt(pic);
  const quiet = pic.rows.filter((r) => r.state !== null);
  const stat = (id: "zones" | "days" | "kwh" | "proposals",
    value: number, icon: LucideIcon) => (
    <li key={id}>
      <StatTile icon={icon} label={say(`bld.s.${id}`)}
        value={id === "kwh" ? <KwhFig value={value} say={say} />
          : value}
        sub={<WhyButton say={say} what={say(`bld.s.${id}`)}
          onOpen={() => setWhy({ kind: "stat", id })} />} />
    </li>);
  return (
    <Page id="building" title={say("bld.title")} lede={say("bld.lede")}
      state={open.length > 0
        ? { word: say("bld.stateLook", { n: open.length }),
          tone: "warning" }
        : { word: say("bld.stateNone"), tone: "success" }}
      actions={<DownloadDoc filename="building-energy"
        doc={() => buildingDoc(pic, port.label.en, c.asOf)} />}>
      <Card as="section" informational ariaLabel={say("bld.sourceHead")}>
        <p className={own.muted}>{say("bld.reading", { label })}</p>
        <PortNote adapter={port.adapter} />
      </Card>
      <ul className={own.totals}>
        {stat("zones", pic.rows.length, Building2)}
        {stat("days", pic.days, CalendarDays)}
        {stat("kwh", pic.totalKwh, BarChart3)}
        {stat("proposals", open.length, ListChecks)}
      </ul>
      <ZoneTable pic={pic} say={say} onWhy={setWhy} />
      <Card as="section" container ariaLabel={say("bld.propHead")}>
        <SectionHeader title={say("bld.propHead")} />
        {quiet.length === 0 ? (
          <Empty compact title={say("bld.emptyTitle")}
            why={say("bld.emptyWhy")} />
        ) : (
          <ul className={own.list} aria-label={say("bld.propLabel")}>
            {quiet.map((r) => (
              <Proposal key={r.zone.id} r={r} pic={pic} say={say}
                onWhy={() => setWhy({ kind: "zone", zone: r.zone.id,
                  fig: "prop" })} />))}
          </ul>)}
      </Card>
      <Setting pic={pic} say={say} onWhy={() =>
        setWhy({ kind: "stat", id: "setting" })} />
      <Basis>{say("bld.basis", { min: MIN_DAYS })}</Basis>
      <Explain why={why} pic={pic} label={label} asOf={c.asOf}
        onClose={() => setWhy(null)} />
    </Page>
  );
}

function WhyButton(p: { say: Say; what: string; onOpen(): void }) {
  return (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      aria-label={p.say("bld.whyFor", { what: p.what })}
      onClick={p.onOpen}>{p.say("bld.why")}</button>
  );
}

type Fig = (typeof FIGS)[number];
const FIGS = ["avg", "peak", "kwh", "per"] as const;

/** A figure with its own "Why this figure" beside it, as the strip's. */
function Cell(p: { r: ZoneRow; fig: Fig; say: Say; onWhy(w: Why): void;
  children: ReactNode }) {
  const { r, fig, say } = p;
  return (
    <td>{p.children} <WhyButton say={say}
      what={`${r.zone.label}, ${say(`bld.fig.${fig}`)}`}
      onOpen={() => p.onWhy({ kind: "zone", zone: r.zone.id, fig })} /></td>
  );
}

/** An energy figure with its unit after it: "kWh", or "ك.و.س" in Arabic. */
function KwhFig(p: { value: number; say: Say }) {
  return (
    // The trailing space keeps the unit a word of its own when the
    // tile's text is read in one run (screen readers, text scans).
    <>{p.value} <span data-unit="kWh">{p.say("bld.unit.kwh")}</span>{" "}</>
  );
}

function ZoneTable(p: { pic: Picture; say: Say; onWhy(w: Why): void }) {
  const { say, onWhy } = p;
  return (
    <Card container>
      <div className={own.tableWrap}>
      <table className={own.table} aria-label={say("bld.tableLabel")}>
        <thead><tr><th>{say("bld.col.zone")}</th>
          <th>{say("bld.col.avg")}</th><th>{say("bld.col.peak")}</th>
          <th>{say("bld.col.kwh")}</th><th>{say("bld.col.per")}</th>
        </tr></thead>
        <tbody>
          {p.pic.rows.map((r) => (
            <tr key={r.zone.id}>
              <td>{r.zone.label}</td>
              <Cell r={r} fig="avg" say={say} onWhy={onWhy}>
                {tenths(r.avgTenths)}</Cell>
              <Cell r={r} fig="peak" say={say} onWhy={onWhy}>
                {r.peak}</Cell>
              <Cell r={r} fig="kwh" say={say} onWhy={onWhy}>
                <KwhFig value={r.kwh} say={say} /></Cell>
              <Cell r={r} fig="per" say={say} onWhy={onWhy}>
                {r.perOccTenths === null ? "-"
                  : tenths(r.perOccTenths)}</Cell>
            </tr>))}
        </tbody>
      </table>
      </div>
    </Card>
  );
}

/** Tasks are written in English, as the rest of the app's task text. */
const sayEn = sayIn("en");

function Proposal(p: { r: ZoneRow; pic: Picture; say: Say;
  onWhy(): void }) {
  const { r, say } = p;
  const c = useDeskLite();
  const act = useDo();
  const days = r.under.map((wd) => say(`bld.wd.${String(wd)}`))
    .join(say("bld.sep"));
  const task = closeTask(r, p.pic.setting, c.asOf, sayEn);
  const word = r.state === "booked" ? "bld.booked"
    : r.state === "left" ? "bld.left" : "bld.look";
  const tone = r.state === "to-look-at" ? "attention"
    : r.state === "booked" ? "info" : "neutral";
  return (
    <Card as="li" variant="flat" container>
      <SectionHeader level={3} title={r.zone.label}
        action={<StatusChip tone={tone}>{say(word)}</StatusChip>} />
      <p className={own.meta}>{say("bld.propose", { zone: r.zone.label,
        pct: p.pic.setting, days })}</p>
      <div className={own.actions}>
        <WhyButton say={say} what={`${r.zone.label}, ${say("bld.s.setting")}`}
          onOpen={p.onWhy} />
        {r.state === "to-look-at" && (
          <>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act.log({ idea: IDEA, kind: "bld-skip",
                ref: r.zone.id }, say("bld.said.skip"))}>
              {say("bld.skip")}</button>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.book({ title: task.title,
                assigneeId: c.viewer.me, dueDate: task.dueDate,
                note: task.note }, { idea: IDEA, kind: "bld-book",
                ref: r.zone.id }, say("bld.said.book"))}>
              {say("bld.book")}</button>
          </>)}
      </div>
    </Card>
  );
}

function Setting(p: { pic: Picture; say: Say; onWhy(): void }) {
  const act = useDo();
  const [draft, setDraft] = useState(String(p.pic.setting));
  const { say } = p;
  return (
    <Card as="section" container ariaLabel={say("bld.setHead")}>
      <SectionHeader title={say("bld.setHead")} />
      <form className={s.row} onSubmit={(e) => {
        e.preventDefault();
        act.log({ idea: IDEA, kind: "bld-setting", ref: "setting",
          data: { pct: clampPct(Number(draft)) } },
        say("bld.said.setting"));
      }}>
        <label className={s.field}>{say("bld.setLabel")}
          <input className={s.input} type="number" inputMode="numeric"
            min={MIN_PCT} max={MAX_PCT} value={draft}
            onChange={(e) => setDraft(e.target.value)} />
        </label>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          {say("bld.setSave")}</button>
      </form>
      <p className={own.muted}>{say(p.pic.entered ? "bld.setSet"
        : "bld.setStart")}</p>
      <WhyButton say={say} what={say("bld.s.setting")} onOpen={p.onWhy} />
    </Card>
  );
}
