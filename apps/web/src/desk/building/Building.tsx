import { useState, type ReactNode } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Empty } from "../../ui/templates";
import { useDeskLite } from "../ctx";
import { PortNote } from "../PortNote";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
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
    value: number) => [say(`bld.s.${id}`), (
    <>{id === "kwh" ? <KwhFig value={value} say={say} /> : value}{" "}
      <WhyButton say={say} what={say(`bld.s.${id}`)}
        onOpen={() => setWhy({ kind: "stat", id })} /></>)] as const;
  return (
    <Page id="building" title={say("bld.title")} lede={say("bld.lede")}
      state={open.length > 0
        ? { word: say("bld.stateLook", { n: open.length }),
          tone: "warning" }
        : { word: say("bld.stateNone"), tone: "success" }}
      actions={<DownloadDoc filename="building-energy"
        doc={() => buildingDoc(pic, port.label.en, c.asOf)} />}>
      <section className={s.section} aria-label={say("bld.sourceHead")}>
        <p className={s.muted}>{say("bld.reading", { label })}</p>
        <PortNote adapter={port.adapter} />
      </section>
      <Strip items={[stat("zones", pic.rows.length),
        stat("days", pic.days), stat("kwh", pic.totalKwh),
        stat("proposals", open.length)]} />
      <ZoneTable pic={pic} say={say} onWhy={setWhy} />
      <section className={s.section} aria-label={say("bld.propHead")}>
        <h2 className={s.h2}>{say("bld.propHead")}</h2>
        {quiet.length === 0 ? (
          <Empty compact title={say("bld.emptyTitle")}
            why={say("bld.emptyWhy")} />
        ) : (
          <ul className={s.list} aria-label={say("bld.propLabel")}>
            {quiet.map((r) => (
              <Proposal key={r.zone.id} r={r} pic={pic} say={say}
                onWhy={() => setWhy({ kind: "zone", zone: r.zone.id,
                  fig: "prop" })} />))}
          </ul>)}
      </section>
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
    <>{p.value} <span data-unit="kWh">{p.say("bld.unit.kwh")}</span></>
  );
}

function ZoneTable(p: { pic: Picture; say: Say; onWhy(w: Why): void }) {
  const { say, onWhy } = p;
  return (
    <div className={s.tableWrap}>
      <table className={s.table} aria-label={say("bld.tableLabel")}>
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
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>{r.zone.label}</h3>
        <Pill strong={r.state === "to-look-at"}>{say(word)}</Pill>
      </div>
      <p>{say("bld.propose", { zone: r.zone.label, pct: p.pic.setting,
        days })}</p>
      <div className={s.actions}>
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
    </li>
  );
}

function Setting(p: { pic: Picture; say: Say; onWhy(): void }) {
  const act = useDo();
  const [draft, setDraft] = useState(String(p.pic.setting));
  const { say } = p;
  return (
    <section className={s.section} aria-label={say("bld.setHead")}>
      <h2 className={s.h2}>{say("bld.setHead")}</h2>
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
      <p className={s.muted}>{say(p.pic.entered ? "bld.setSet"
        : "bld.setStart")}</p>
      <WhyButton say={say} what={say("bld.s.setting")} onOpen={p.onWhy} />
    </section>
  );
}
