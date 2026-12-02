import { useState } from "react";
import { addDays } from "@payroll/engine";
import { hrefOf, navigate } from "../../demo/route";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { MIN_GROUP } from "../../intel/people/data";
import { Page, Problems } from "../parts";
import { staffOf } from "../people";
import s from "../engage.module.css";
import { pollPhase } from "./model";
import { KIND_WORD, type PollsCtx, usePolls } from "./pollView";
import { PollMissing } from "./PollPage";
import { pollProblems, tidyPoll, type PollProblem } from "./validate";
import type { Poll, PollAudience, PollKind } from "./types";

const MAX_OPTIONS = 8;
const MIN_OPTIONS = 2;

const blank = (id: string, me: string, today: string): Poll => ({ id,
  question: "", options: ["", ""], kind: "single",
  audience: { kind: "company" }, anonymous: true, minGroup: MIN_GROUP,
  opensOn: today, closesOn: addDays(today, 14), closedNow: false,
  status: "draft", shareWith: "author", createdBy: me });

/**
 * `#/engage/poll-builder[/<id>]`: HR writes a poll: one question, two to
 * eight options, single or several choices, who is asked, whether votes
 * are anonymous, the smallest group for results, the dates and who may
 * see results. A draft can be saved or published (both checked first).
 * A sent poll is locked; an open one can be closed now.
 */
export function PollBuilder(p: { id?: string | undefined }) {
  const x = usePolls();
  const found = p.id === undefined ? undefined : x.polls.defs[p.id];
  if (!x.canBuild || (p.id !== undefined && (found === undefined ||
    pollPhase(found, x.today) === "closed"))) {
    return <PollMissing x={x} />;
  }
  const id = found?.id ?? `pl-new-${String(x.polls.next)}`;
  const start = found ?? blank(id, x.me, x.today);
  return <Form key={p.id ?? "new"} x={x} start={start} />;
}

function Form(p: { x: PollsCtx; start: Poll }) {
  const { x, start } = p;
  const { say } = x;
  const [def, set] = useState<Poll>(start);
  const [bad, setBad] = useState<string[]>([]);
  const [sure, setSure] = useState(false);
  const locked = start.status === "published";
  const phase = pollPhase(start, x.today);
  const depts = x.d.people.departments();
  const staff = staffOf(x.d);
  const a = def.audience;
  const put = (patch: Partial<Poll>): void => set({ ...def, ...patch });
  const setOption = (i: number, text: string): void => put({ options:
    def.options.map((o, k) => k === i ? text : o) });
  const removeOption = (i: number): void => put({ options:
    def.options.filter((_o, k) => k !== i) });
  const setKind = (kind: PollAudience["kind"]): void => put({ audience:
    kind === "company" ? { kind: "company" }
      : kind === "department" ? { kind: "department",
        departmentId: depts[0]?.id ?? "" }
        : { kind: "list", ids: [] } });
  const tell = (list: PollProblem[]): string[] =>
    list.map((q) => say(q.key, q.vars));
  const submit = (publish: boolean): void => {
    const status: Poll["status"] = publish ? "published" : "draft";
    const clean: Poll = { ...tidyPoll(def), status };
    const list = pollProblems(clean, x.today, publish);
    setBad(tell(list));
    if (list.length > 0) return;
    x.act({ type: "poll-save", op: publish ? "publish" : "save",
      def: clean, today: x.today },
    publish ? "pl.toast.published" : "pl.toast.saved");
    navigate("engage", "poll", clean.id);
  };
  const close = (): void => {
    const closesOn = start.closesOn < x.today ? start.closesOn : x.today;
    x.act({ type: "poll-save", op: "close", today: x.today,
      def: { ...start, closedNow: true, closesOn } }, "pl.toast.closed");
    navigate("engage", "poll", start.id);
  };
  return (
    <Page id="pl-builder" title={say("pl.bd.title")}
      lede={say("pl.bd.lede")}
      back={{ label: say("pl.allPolls"), href: hrefOf("engage", "polls") }}>
      {locked && <p className={s.basis} role="status">
        {say("pl.bd.locked")}</p>}
      <Card variant="flat" pad="md" container>
        <div className={s.form} inert={locked}>
          <label className={s.field}><span>{say("pl.bd.question")}</span>
            <input className={s.input} value={def.question}
              onChange={(e) => put({ question: e.target.value })} /></label>
          <fieldset className={s.fieldset}>
            <legend>{say("pl.options")}</legend>
            {def.options.map((o, i) => (
              <div key={i} className={s.row}>
                <label className={s.field}>
                  <span>{say("pl.bd.option", { n: i + 1 })}</span>
                  <input className={s.input} value={o}
                    onChange={(e) => setOption(i, e.target.value)} /></label>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  disabled={def.options.length <= MIN_OPTIONS}
                  onClick={() => removeOption(i)}>{say("pl.bd.remove")}
                </button>
              </div>))}
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={def.options.length >= MAX_OPTIONS}
                onClick={() => put({ options: [...def.options, ""] })}>
                {say("pl.bd.addOption")}</button>
            </div>
          </fieldset>
          <div className={s.row}>
            <label className={s.field}><span>{say("pl.bd.kind")}</span>
              <select className={s.input} value={def.kind} onChange={(e) =>
                put({ kind: e.target.value as PollKind })}>
                <option value="single">{say(KIND_WORD.single)}</option>
                <option value="multi">{say(KIND_WORD.multi)}</option>
              </select></label>
            <label className={s.field}><span>{say("pl.audience")}</span>
              <select className={s.input} value={a.kind} onChange={(e) =>
                setKind(e.target.value as PollAudience["kind"])}>
                <option value="company">{say("pl.aud.company")}</option>
                <option value="department">{say("pl.aud.department")}</option>
                <option value="list">{say("pl.aud.list")}</option>
              </select></label>
            {a.kind === "department" && (
              <label className={s.field}><span>{say("pl.bd.dept")}</span>
                <select className={s.input} value={a.departmentId}
                  onChange={(e) => put({ audience: { kind: "department",
                    departmentId: e.target.value } })}>
                  {depts.map((r) => <option key={r.id} value={r.id}>
                    {r.name[x.lang]}</option>)}
                </select></label>)}
          </div>
          {a.kind === "list" && (
            <div className={s.form}>
              <span className={s.meta}>{say("pl.bd.pick")}</span>
              {staff.map((m) => {
                const on = a.ids.includes(m.id);
                return (
                  <label key={m.id} className={s.check}>
                    <input type="checkbox" checked={on} onChange={() => put({
                      audience: { kind: "list", ids: on
                        ? a.ids.filter((i) => i !== m.id)
                        : [...a.ids, m.id].sort() } })} />
                    <span>{x.nameOf(m.id)}</span>
                  </label>);
              })}
            </div>)}
          <label className={s.check}>
            <input type="checkbox" checked={def.anonymous}
              onChange={(e) => put({ anonymous: e.target.checked })} />
            <span>{say("pl.bd.anon")}</span>
          </label>
          <label className={s.field}>
            <span>{say("pl.bd.min", { n: MIN_GROUP })}</span>
            <input className={s.input} type="number" min={MIN_GROUP}
              value={def.minGroup} onChange={(e) => put({
                minGroup: Number(e.target.value) })} /></label>
          <p className={s.meta}>{say("pl.bd.minNote")}</p>
          <div className={s.row}>
            <label className={s.field}><span>{say("pl.bd.opens")}</span>
              <input className={s.input} type="date" value={def.opensOn}
                onChange={(e) => put({ opensOn: e.target.value })} /></label>
            <label className={s.field}><span>{say("pl.bd.closes")}</span>
              <input className={s.input} type="date" value={def.closesOn}
                onChange={(e) => put({ closesOn: e.target.value })} /></label>
          </div>
          <label className={s.field}><span>{say("pl.bd.share")}</span>
            <select className={s.input} value={def.shareWith} onChange={(e) =>
              put({ shareWith: e.target.value as Poll["shareWith"] })}>
              <option value="author">{say("pl.share.author")}</option>
              <option value="voters">{say("pl.share.voters")}</option>
            </select></label>
        </div>
      </Card>
      <Problems list={bad} />
      {locked ? (
        phase === "open" && (sure ? (
          <div className={s.actions}>
            <span role="status">{say("pl.closeAsk")}</span>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={close}>{say("pl.yesClose")}</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setSure(false)}>{say("pl.cancel")}</button>
          </div>
        ) : (
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setSure(true)}>{say("pl.closeNow")}</button>
          </div>))
      ) : (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => submit(false)}>{say("pl.bd.save")}</button>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => submit(true)}>{say("pl.publish")}</button>
        </div>)}
    </Page>
  );
}
