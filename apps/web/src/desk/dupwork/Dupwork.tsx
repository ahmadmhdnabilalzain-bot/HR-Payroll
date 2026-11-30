import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { peekTime } from "../../demo/data/time-load";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Empty } from "../../ui/templates";
import { useDesk } from "../ctx";
import { deskItemId } from "../define";
import { PortNote } from "../PortNote";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
import { demoTracker } from "./demo-adapter";
import { dupDoc } from "./doc";
import { Explain, type Why } from "./Explain";
import { bookedIds, clampPct, IDEA, MIN_PCT, MAX_PCT, MIN_SHARED, picture,
  talkTask, toLookAt, type Pair, type Picture } from "./model";
import { ownTasks } from "./own-adapter";
import { sayIn, useWords, type Say } from "./words";

/**
 * `#/desk/dup-work`: possible overlap between teams, read through the
 * work-tracker port. A pair is "to look at"; a person books a talk
 * between the two teams, as a task, or marks it not a duplicate. Titles
 * and team labels only: no person is read, named or scored.
 */
export function Dupwork(p: { rest: string[] }) {
  const c = useDesk();
  const { state } = useDemo();
  const say = useWords();
  const { lang } = useLocale();
  const [src, setSrc] = useState<"demo" | "own">("demo");
  const [why, setWhy] = useState<Why | null>(null);
  const port = src === "demo" ? demoTracker(c.asOf)
    : ownTasks(c, peekTime(), bookedIds(state));
  const pic = picture(c, state, port);
  const label = port.label[lang];
  const [ref] = p.rest;
  const open = toLookAt(pic);
  const shown = ref === undefined ? pic.pairs
    : pic.pairs.filter((x) => x.ref === ref);
  const stat = (id: "items" | "teams" | "pairs" | "setting",
    value: string | number) => [say(`dup.s.${id}`), (
    <>{value} <WhyButton say={say} what={say(`dup.s.${id}`)}
      onOpen={() => setWhy({ kind: "stat", id })} /></>)] as const;
  return (
    <Page id="dup-work" title={say("dup.title")} lede={say("dup.lede")}
      state={open.length > 0
        ? { word: say("dup.stateLook", { n: open.length }),
          tone: "warning" }
        : { word: say("dup.stateNone"), tone: "success" }}
      {...(ref === undefined ? {} : { back: { label: say("dup.title"),
        href: hrefOf("desk", "dup-work") } })}
      actions={<DownloadDoc filename="duplicate-work"
        doc={() => dupDoc(pic, port.label.en, c.asOf)} />}>
      <section className={s.section} aria-label={say("dup.sourceHead")}>
        <h2 className={s.h2}>{say("dup.sourceHead")}</h2>
        <div className={s.actions}>
          {(["demo", "own"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={src === k}
              className={`${b.btn} ${src === k ? b.primary : b.secondary}`}
              onClick={() => setSrc(k)}>
              {say(k === "demo" ? "dup.sourceDemo" : "dup.sourceOwn")}
            </button>))}
        </div>
        <p className={s.muted}>{say("dup.reading", { label })}</p>
        <PortNote adapter={port.adapter} />
      </section>
      <Strip items={[stat("items", pic.considered),
        stat("teams", pic.teams), stat("pairs", open.length),
        stat("setting", `${String(pic.setting)}%`)]} />
      {shown.length === 0 ? (
        <Empty compact title={say("dup.emptyTitle")}
          why={say("dup.emptyWhy")} />
      ) : (
        <ul className={s.list} aria-label={say("dup.listLabel")}>
          {shown.map((x) => (
            <PairCard key={x.ref} x={x} say={say}
              onWhy={() => setWhy({ kind: "pair", pair: x })} />))}
        </ul>)}
      <Setting pic={pic} say={say} />
      <Basis>{say("dup.basis", { min: MIN_SHARED })}</Basis>
      <Explain why={why} pic={pic} label={label} asOf={c.asOf}
        onClose={() => setWhy(null)} />
    </Page>
  );
}

function WhyButton(p: { say: Say; what: string; onOpen(): void }) {
  return (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      aria-label={p.say("dup.whyFor", { what: p.what })}
      onClick={p.onOpen}>{p.say("dup.why")}</button>
  );
}

function PairCard(p: { x: Pair; say: Say; onWhy(): void }) {
  const { x, say } = p;
  const c = useDesk();
  const act = useDo();
  const { lang } = useLocale();
  const day = (iso: string): string => formatDate(iso, lang);
  const line = (i: Pair["a"]): string => say("dup.itemLine", {
    team: i.team, tracker: i.tracker, title: i.title,
    date: day(i.created) });
  const word = x.state === "to-look-at" ? "dup.look"
    : x.state === "talk" ? "dup.talkBooked" : "dup.notDup";
  const task = talkTask(x, c.asOf, sayEn);
  const manager = c.staff.find((q) => q.department.en === x.a.team &&
    /manager|head|director/i.test(q.role.en));
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>
          <a href={itemHref("desk", deskItemId("dup-work", x.ref))}>
            {say("dup.pairTitle", { a: x.a.team, b: x.b.team })}</a></h3>
        <Pill strong={x.state === "to-look-at"}>{say(word)}</Pill>
      </div>
      <p className={s.meta}>{line(x.a)}</p>
      <p className={s.meta}>{line(x.b)}</p>
      <p>{say("dup.shared", { words: x.score.shared.join(", ") })}{" "}
        {say("dup.score", { pct: x.score.pct, n: x.score.shared.length,
          u: x.score.union })}</p>
      <div className={s.actions}>
        <WhyButton say={say} what={say("dup.pairTitle",
          { a: x.a.team, b: x.b.team })} onOpen={p.onWhy} />
        {x.state === "to-look-at" && (
          <>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act.log({ idea: IDEA, kind: "dup-not",
                ref: x.ref }, say("dup.said.not"))}>
              {say("dup.not")}</button>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.book({ title: task.title,
                assigneeId: manager?.id ?? c.viewer.me,
                dueDate: task.dueDate, note: task.note },
              { idea: IDEA, kind: "dup-talk", ref: x.ref },
              say("dup.said.talk"))}>{say("dup.book")}</button>
          </>)}
      </div>
    </li>
  );
}

/** Tasks are written in English, as the rest of the app's task text. */
const sayEn = sayIn("en");

function Setting(p: { pic: Picture; say: Say }) {
  const act = useDo();
  const [draft, setDraft] = useState(String(p.pic.setting));
  const { say } = p;
  return (
    <section className={s.section} aria-label={say("dup.setHead")}>
      <h2 className={s.h2}>{say("dup.setHead")}</h2>
      <form className={s.row} onSubmit={(e) => {
        e.preventDefault();
        act.log({ idea: IDEA, kind: "dup-setting", ref: "setting",
          data: { pct: clampPct(Number(draft)) } },
        say("dup.said.setting"));
      }}>
        <label className={s.field}>{say("dup.setLabel")}
          <input className={s.input} type="number" inputMode="numeric"
            min={MIN_PCT} max={MAX_PCT} value={draft}
            onChange={(e) => setDraft(e.target.value)} />
        </label>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          {say("dup.setSave")}</button>
      </form>
      <p className={s.muted}>{say(p.pic.entered ? "dup.setSet"
        : "dup.setStart")}</p>
    </section>
  );
}
