import { useState } from "react";
import b from "../ui/button.module.css";
import { mayEdit } from "./access";
import type { ContentInput } from "./actions";
import { Empty, Field, Page, Tabs, mktHref } from "./bits";
import { ContentStates } from "./calendar-bits";
import { CHANNELS, PLATFORMS, type Channel, type MktContent,
  type Platform } from "./model";
import type { Mkt } from "./useMarketing";
import { isDay, pad } from "./util";
import { EN, type WordKey } from "./words";
import s from "./marketing.module.css";
import e from "./marketing-events.module.css";

/** Add a content line, or edit one (`line`). */
export function ContentForm(p: { mkt: Mkt; date: string;
  line?: MktContent }) {
  const m = p.mkt;
  const { say } = m;
  const old = p.line;
  const [title, setTitle] = useState(old?.title ?? "");
  const [titleAr, setTitleAr] = useState(old?.titleAr ?? "");
  const [channel, setChannel] = useState<Channel>(old?.channel ??
    "social");
  const [platform, setPlatform] = useState<Platform | "">(
    old?.platform ?? "");
  const [date, setDate] = useState(old?.date ?? p.date);
  const [camp, setCamp] = useState(old?.campaignId ?? "");
  const [note, setNote] = useState(old?.note ?? "");
  const [errs, setErrs] = useState<WordKey[]>([]);
  const [done, setDone] = useState("");
  const go = (): void => {
    const bad: WordKey[] = [];
    if (title.trim() === "") bad.push("cal.err.title");
    if (!isDay(date)) bad.push("cal.err.date");
    if (channel === "social" && platform === "") {
      bad.push("cal.err.platform");
    }
    setErrs(bad);
    setDone("");
    if (bad.length > 0) return;
    const content: ContentInput = { id: old?.id ?? "", title, titleAr,
      channel, platform: channel === "social" ? platform : "", date,
      campaignId: camp, note };
    m.act({ type: "mkt-content-save", content, by: m.me, on: m.today });
    setDone(old === undefined ? say("cal.added", { title: title.trim() })
      : say("cal.saved"));
    if (old === undefined) {
      setTitle("");
      setTitleAr("");
      setNote("");
    }
  };
  return (
    <form className={s.form} noValidate onSubmit={(x) => {
      x.preventDefault();
      go();
    }}>
      <div className={s.grid2}>
        <Field label={say("cal.f.title")}>
          <input value={title} onChange={(x) => setTitle(x.target.value)}
          /></Field>
        <Field label={say("cal.f.titleAr")}>
          <input value={titleAr} dir="rtl" onChange={(x) =>
            setTitleAr(x.target.value)} /></Field>
        <Field label={say("cal.f.channel")}>
          <select value={channel} onChange={(x) =>
            setChannel(x.target.value as Channel)}>
            {CHANNELS.map((c) => <option key={c} value={c}>
              {say(`core.ch.${c}` as WordKey)}</option>)}
          </select></Field>
        {channel === "social" ? (
          <Field label={say("cal.f.platform")}>
            <select value={platform} onChange={(x) =>
              setPlatform(x.target.value as Platform | "")}>
              <option value="">{say("core.none")}</option>
              {PLATFORMS.map((c) => <option key={c} value={c}>
                {say(`core.pl.${c}` as WordKey)}</option>)}
            </select></Field>) : null}
        <Field label={say("cal.f.date")}>
          <input type="date" value={date} onChange={(x) =>
            setDate(x.target.value)} /></Field>
        <Field label={say("cal.f.campaign")}>
          <select value={camp} onChange={(x) => setCamp(x.target.value)}>
            <option value="">{say("core.none")}</option>
            {m.w.campaigns.map((c) => <option key={c.id} value={c.id}>
              {m.name(c)}</option>)}
          </select></Field>
      </div>
      <Field label={say("cal.f.note")}>
        <textarea value={note} onChange={(x) => setNote(x.target.value)}
        /></Field>
      {errs.length === 0 ? null : (
        <ul className={e.plain} role="alert">
          {errs.map((k) => <li key={k} className={s.error}>{say(k)}</li>)}
        </ul>)}
      {done === "" ? null : <p className={e.status} role="status">
        {done}</p>}
      <div className={s.actions}>
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {say(old === undefined ? "cal.f.add" : "cal.f.save")}</button>
      </div>
    </form>
  );
}

/** `#/marketing/calendar/item/<id>`: one content line. */
export function CalendarItem(p: { mkt: Mkt; id: string }) {
  const m = p.mkt;
  const { say } = m;
  const x = m.w.content.find((y) => y.id === p.id);
  const back = <a className={`${b.btn} ${b.secondary}`}
    href={mktHref("calendar")}>{say("cal.item.back")}</a>;
  if (x === undefined) {
    return <Page title={say("cal.item.notFound")}><Tabs at="calendar" />
      {back}</Page>;
  }
  const camp = m.w.campaigns.find((c) => c.id === x.campaignId);
  const may = m.canWork && mayEdit(m.access, m.me, x.owner);
  const hist = m.w.history.filter((h) => h.recordKind === "content" &&
    h.recordId === x.id);
  const chan = x.platform === "" ? say(`core.ch.${x.channel}` as WordKey)
    : say(`core.pl.${x.platform}` as WordKey);
  return (
    <Page title={m.title(x)}>
      <Tabs at="calendar" />
      <p className={s.actions}>
        <span className={s.pill}>{say(`core.cn.${x.state}` as WordKey)}
        </span>{back}</p>
      <dl className={e.facts}>
        <div><dt>{say("cal.item.date")}</dt><dd>{m.day(x.date)}</dd></div>
        <div><dt>{say("cal.item.channel")}</dt><dd>{chan}</dd></div>
        <div><dt>{say("cal.item.campaign")}</dt><dd>{camp === undefined
          ? say("core.none") : <a className={e.link}
            href={mktHref("campaigns", camp.id)}>{m.name(camp)}</a>}
        </dd></div>
        <div><dt>{say("cal.item.owner")}</dt><dd>{m.who(x.owner)}</dd>
        </div>
      </dl>
      {x.note === "" ? null : <p className={s.muted}>{x.note}</p>}
      <h2 className={s.h2}>{say("cal.state.label")}</h2>
      {may ? <ContentStates mkt={m} line={x} /> : <p className={s.muted}>
        {say("cal.item.cantEdit")}</p>}
      {may ? <>
        <h2 className={s.h2}>{say("cal.item.edit")}</h2>
        <ContentForm key={`${x.id}-${x.date}-${x.title}`} mkt={m}
          date={x.date} line={x} /></> : null}
      <h2 className={s.h2}>{say("cal.h.title")}</h2>
      {hist.length === 0 ? <Empty text={say("cal.h.empty")} /> : (
        <ol className={e.timeline}>
          {hist.map((h) => {
            const k = `cal.h.${h.kind}`;
            return (
              <li key={h.id}>
                <span className={s.when}>{m.day(h.on)}
                  {" · "}{m.who(h.by)}</span>
                <span>{k in EN ? say(k as WordKey) : h.kind}</span>
              </li>);
          })}
        </ol>)}
    </Page>
  );
}

/** The id the next content line will get (for a link after saving). */
export const nextContentId = (m: Mkt): string =>
  `cnt-${pad(m.state.marketing.next.content)}`;
