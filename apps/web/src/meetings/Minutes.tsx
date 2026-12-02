import { useState } from "react";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { assist, type AssistPerson } from "./assistant";
import { MAX_NOTES, type Meeting, attendees } from "./model";
import { Lines, Part } from "./pageParts";
import { ProposedTasks } from "./ProposedTasks";
import { RulesUsed } from "./RulesUsed";
import s from "./page.module.css";
import type { Page } from "./usePage";

interface Rec {
  continuous: boolean; lang: string; onresult: ((e: RecEvent) => void) | null;
  onend: (() => void) | null; start(): void; stop(): void;
}
interface RecEvent { resultIndex: number; results: ArrayLike<
  { isFinal: boolean; 0: { transcript: string } }> }
type RecCtor = new () => Rec;

const recOf = (): RecCtor | null => {
  const w = window as unknown as Record<string, RecCtor | undefined>;
  return w["SpeechRecognition"] ?? w["webkitSpeechRecognition"] ?? null;
};

function Dictate(p: { o: Page; add: (t: string) => void }) {
  const [rec, setRec] = useState<Rec | null>(null);
  const Ctor = recOf();
  if (Ctor === null) return null;
  const go = (): void => {
    const r = new Ctor();
    r.continuous = true;
    r.lang = p.o.lang === "ar" ? "ar-AE" : "en-GB";
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const x = e.results[i];
        if (x?.isFinal === true) p.add(x[0].transcript);
      }
    };
    r.onend = () => setRec(null);
    r.start();
    setRec(r);
  };
  return (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      aria-pressed={rec !== null}
      onClick={() => rec === null ? go() : rec.stop()}>
      {p.o.say(rec === null ? "minutes.dictate" : "minutes.stop")}</button>
  );
}

function peopleOf(o: Page, m: Meeting): AssistPerson[] {
  return [...new Set(attendees(m))].map((id) => {
    const n = o.data.employee(id).name;
    return { id, names: [...new Set([n.en, n.en.split(" ")[0] ?? n.en,
      n.ar])].filter((x) => x !== "") };
  });
}

/** Notes, the Meeting assistant, the saved minutes and the tasks. */
export function MinutesPart(p: { o: Page; m: Meeting }) {
  const { o, m } = p;
  const { say } = o;
  const toast = useToast();
  const [notes, setNotes] = useState(m.minutes?.notes ?? "");
  const edit = o.mayWork(m) && m.cancelled === null;
  const x = m.minutes;
  const locked = x?.tasks.some((t) => t.state === "accepted") === true;
  const run = (): void => {
    const r = assist({ notes, today: o.today, people: peopleOf(o, m) });
    o.act({ type: "meeting-minutes", id: m.id, minutes: { notes,
      summary: r.summary, decisions: r.decisions, open: r.open,
      tasks: r.tasks.map((t) => ({ ...t, state: "proposed",
        taskId: null })), by: o.me, on: o.stamp() } });
    toast.show(say("minutes.toast"));
  };
  return (
    <Part id="mt-minutes" title={say("minutes.title")}>
      {edit && (
        <div className={s.form}>
          <label className={s.field}>{say("minutes.notes")}
            <textarea value={notes} maxLength={MAX_NOTES}
              onChange={(e) => setNotes(e.target.value)} /></label>
          <p className={s.muted}>{say("minutes.count", { n: notes.length,
            max: MAX_NOTES })}</p>
          <div className={s.actions}>
            <Dictate o={o} add={(t) => setNotes((v) =>
              `${v}${v === "" ? "" : " "}${t.trim()}`.slice(0, MAX_NOTES))} />
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={notes.trim() === "" || locked} onClick={run}>
              {say("minutes.run")}</button>
            <RulesUsed />
          </div>
          <p className={s.muted}>{say("minutes.rules")}</p>
          {notes.trim() === "" && <p className={s.muted}>
            {say("minutes.noNotes")}</p>}
          {locked && <p className={s.muted}>{say("minutes.locked")}</p>}
        </div>)}
      {x === null ? <p className={s.muted}>{say("minutes.empty")}</p> : (
        <>
          <p className={s.muted}>{say("minutes.by", { name: o.name(x.by),
            date: o.day(x.on) })}</p>
          <h3 className={s.sub}>{say("minutes.summary")}</h3>
          <Lines items={x.summary} say={say} />
          <h3 className={s.sub}>{say("minutes.decisions")}</h3>
          <Lines items={x.decisions} say={say} />
          <h3 className={s.sub}>{say("minutes.open")}</h3>
          <Lines items={x.open} say={say} />
          <ProposedTasks o={o} m={m} edit={edit} />
        </>)}
    </Part>
  );
}
