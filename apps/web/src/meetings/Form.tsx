import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { Finder, Strips, Warnings } from "./Availability";
import { addDays } from "./availability";
import {
  idOf,
  whyNotMeeting,
  type MeetingInput,
} from "./model";
import { PeoplePicker } from "./PeoplePicker";
import { SlotPicker } from "./SlotPicker";
import { useMeetings } from "./useMeetings";
import s from "./meetings.module.css";

const REASONS = ["title", "agenda", "date", "time", "duration", "reminder",
  "repeat", "link", "people", "oneone"];

/** The "Open the one-to-one brief" link: the brief of the one person. */
export const briefHref = (personId: string): string =>
  hrefOf("intel", "one-on-one", personId);

/**
 * Schedule a meeting: title, agenda, people, time, link and the
 * availability of the people picked. Someone who is not working that
 * day is a warning, never a block; the organiser may still invite.
 */
export function MeetingForm(p: { withId?: string | undefined;
  call?: boolean }) {
  const o = useMeetings();
  const { say, me, today } = o;
  const toast = useToast();
  const first = p.withId !== undefined && p.withId !== me ? [p.withId] : [];
  const [v, setV] = useState<MeetingInput>(() => ({ title: first[0] ===
    undefined || p.call !== true ? "" : say("form.prefill",
    { name: o.person(first[0]) }), agenda: "", organiserId: me,
  date: addDays(today, 1), time: "10:00", durationMin: 30, link: "",
  inviteeIds: first, repeat: "none", oneOne: p.call === true &&
    first.length === 1, remindMin: 15 }));
  const [problem, setProblem] = useState("");
  if (!o.may) return <Outside />;
  const set = (x: Partial<MeetingInput>): void => setV({ ...v, ...x });
  const one = v.inviteeIds.length === 1;
  const input = { ...v, link: v.link.trim(), oneOne: v.oneOne && one };
  const send = (): void => {
    const why = whyNotMeeting(input, today);
    if (why !== null) {
      setProblem(say(`form.why.${REASONS.includes(why) ? why : "refused"}`));
      return;
    }
    const id = idOf(o.state.meetings.seq);
    o.dispatch({ type: "meeting-create", input, by: me, on: o.stamp() });
    toast.show(say("form.sent"));
    location.hash = hrefOf("meetings", id);
  };
  return (
    <div className={s.wrap}>
      <PageHead title={say("form.title")} lede={say("form.lede")} />
      <form className={s.form} noValidate data-meeting-form
        onSubmit={(e) => { e.preventDefault(); send(); }}>
        <Card pad="md" container>
          <div className={s.stack}>
            <label className={s.field}>{say("form.f.title")}
              <input value={v.title} maxLength={100}
                onChange={(e) => set({ title: e.target.value })} /></label>
            <label className={s.field}>{say("form.f.agenda")}
              <textarea value={v.agenda} maxLength={1500}
                onChange={(e) => set({ agenda: e.target.value })} /></label>
            <PeoplePicker say={say} options={o.pickable()}
              chosen={v.inviteeIds}
              onChange={(inviteeIds) => set({ inviteeIds })} />
            {one && (
              <div className={s.field}>
                <label className={s.check}>
                  <input type="checkbox" checked={v.oneOne}
                    onChange={(e) => set({ oneOne: e.target.checked })} />
                  {say("form.f.oneOne")}</label>
                <p className={s.muted}>{say("form.oneOneHint")}{" "}
                  {o.mayBrief(v.inviteeIds[0] ?? "") && (
                    <a href={briefHref(v.inviteeIds[0] ?? "")}>
                      {say("form.brief")}</a>)}</p>
              </div>)}
          </div>
        </Card>
        <Card pad="md" container>
          <div className={s.stack}>
            <SlotPicker say={say} today={today} value={v}
              onChange={(x) => set(x)} />
            <Finder say={say} facts={o.facts} ids={v.inviteeIds} input={v}
              day={o.day} use={(x) => set({ date: x.date, time: x.time })} />
            <Warnings say={say} facts={o.facts} ids={v.inviteeIds}
              name={o.person} date={v.date} time={v.time}
              mins={v.durationMin} />
          </div>
        </Card>
        <Strips say={say} facts={o.facts} ids={v.inviteeIds} name={o.person}
          date={v.date} day={o.day(v.date)} />
        <Card pad="md" container>
          <div className={s.stack}>
            <label className={s.field}>{say("form.f.link")}
              <input type="url" inputMode="url" value={v.link} dir="ltr"
                placeholder="https://" onChange={(e) =>
                  set({ link: e.target.value })} /></label>
            <p className={s.muted}>{say("form.linkHint")}</p>
          </div>
        </Card>
        {problem !== "" && <p className={s.error} role="alert">{problem}
        </p>}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("form.send")}</button>
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("meetings")}>{say("form.cancel")}</a>
        </div>
      </form>
    </div>
  );
}
