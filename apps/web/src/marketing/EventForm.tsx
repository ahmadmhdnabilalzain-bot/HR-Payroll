import { useState } from "react";
import { navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { mayEdit } from "./access";
import type { EventInput } from "./actions";
import { Field, Page, Tabs, mktHref } from "./bits";
import { EVENT_KINDS, type EventKind } from "./model";
import type { Mkt } from "./useMarketing";
import { isDay, isTime, pad } from "./util";
import type { WordKey } from "./words";
import s from "./marketing.module.css";

/** `#/marketing/events/new` and `.../<id>/edit`. */
export function EventForm(p: { mkt: Mkt; id: string }) {
  const m = p.mkt;
  const { say } = m;
  const old = m.w.events.find((x) => x.id === p.id);
  const [kind, setKind] = useState<EventKind>(old?.kind ?? "event");
  const [title, setTitle] = useState(old?.title ?? "");
  const [titleAr, setTitleAr] = useState(old?.titleAr ?? "");
  const [date, setDate] = useState(old?.date ?? m.today);
  const [time, setTime] = useState(old?.time ?? "10:00");
  const [minutes, setMinutes] = useState(String(old?.minutes ?? 60));
  const [place, setPlace] = useState(old?.place ?? "");
  const [capacity, setCapacity] = useState(String(old?.capacity ?? 30));
  const [camp, setCamp] = useState(old?.campaignId ?? "");
  const [note, setNote] = useState(old?.note ?? "");
  const [errs, setErrs] = useState<WordKey[]>([]);
  const allowed = m.canWork && (p.id === "" || (old !== undefined &&
    old.state !== "held" && mayEdit(m.access, m.me, old.owner)));
  if (p.id !== "" && old === undefined) {
    return <Page title={say("evt.notFound")}><Tabs at="events" />
      <a className={`${b.btn} ${b.secondary}`}
        href={mktHref("events")}>{say("evt.back")}</a></Page>;
  }
  const save = (): void => {
    const mins = Number(minutes);
    const cap = Number(capacity);
    const bad: WordKey[] = [];
    if (title.trim() === "") bad.push("evt.err.title");
    if (!isDay(date)) bad.push("evt.err.date");
    if (!isTime(time)) bad.push("evt.err.time");
    if (!Number.isInteger(mins) || mins < 5 || mins > 1440) {
      bad.push("evt.err.minutes");
    }
    if (!Number.isInteger(cap) || cap < 1 || cap > 10000) {
      bad.push("evt.err.capacity");
    }
    setErrs(bad);
    if (bad.length > 0) return;
    const event: EventInput = { id: p.id, title, titleAr, kind, date, time,
      minutes: mins, place, capacity: cap, campaignId: camp, note };
    m.act({ type: "mkt-event-save", event, by: m.me, on: m.today });
    navigate("marketing", "events", p.id === "" ? `evt-${pad(
      m.state.marketing.next.event)}` : p.id);
  };
  return (
    <Page title={say(p.id === "" ? "evt.f.new" : "evt.f.edit")}>
      <Tabs at="events" />
      {allowed ? (
        <form className={s.form} noValidate onSubmit={(x) => {
          x.preventDefault();
          save();
        }}>
          <Field label={say("evt.f.kind")}>
            <select value={kind} onChange={(x) =>
              setKind(x.target.value as EventKind)}>
              {EVENT_KINDS.map((k) => <option key={k} value={k}>
                {say(`core.ek.${k}` as WordKey)}</option>)}
            </select></Field>
          <div className={s.grid2}>
            <Field label={say("evt.f.title")}>
              <input value={title} onChange={(x) =>
                setTitle(x.target.value)} /></Field>
            <Field label={say("evt.f.titleAr")}>
              <input value={titleAr} dir="rtl" onChange={(x) =>
                setTitleAr(x.target.value)} /></Field>
            <Field label={say("evt.f.date")}>
              <input type="date" value={date} onChange={(x) =>
                setDate(x.target.value)} /></Field>
            <Field label={say("evt.f.time")}>
              <input value={time} dir="ltr" inputMode="numeric"
                onChange={(x) => setTime(x.target.value)} /></Field>
            <Field label={say("evt.f.minutes")}>
              <input value={minutes} inputMode="numeric" dir="ltr"
                onChange={(x) => setMinutes(x.target.value)} /></Field>
            <Field label={say("evt.f.capacity")}>
              <input value={capacity} inputMode="numeric" dir="ltr"
                onChange={(x) => setCapacity(x.target.value)} /></Field>
          </div>
          <Field label={say("evt.f.place")}
            {...(kind === "webinar" ? { hint: say("evt.f.placeWeb") }
              : {})}>
            <input value={place} onChange={(x) =>
              setPlace(x.target.value)} /></Field>
          <Field label={say("evt.f.campaign")}>
            <select value={camp} onChange={(x) =>
              setCamp(x.target.value)}>
              <option value="">{say("core.none")}</option>
              {m.w.campaigns.map((c) => <option key={c.id} value={c.id}>
                {m.name(c)}</option>)}
            </select></Field>
          <Field label={say("evt.f.note")}>
            <textarea value={note} onChange={(x) =>
              setNote(x.target.value)} /></Field>
          {errs.length === 0 ? null : (
            <ul className={s.list} role="alert">
              {errs.map((k) => <li key={k} className={s.error}>{say(k)}
              </li>)}
            </ul>)}
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {say("evt.f.save")}</button>
            <a className={`${b.btn} ${b.secondary}`}
              href={mktHref("events", ...(p.id === "" ? [] : [p.id]))}>
              {say("core.cancel")}</a>
          </div>
        </form>) : <p className={s.honest}>{say("evt.f.cantEdit")}</p>}
    </Page>
  );
}
