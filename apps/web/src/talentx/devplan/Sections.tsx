import { useState } from "react";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit";
import { ACTION_STATUSES, ACTION_TYPES, CHECK_STATUSES, GOAL_STATUSES,
  LEVELS, type Plan } from "./model";
import type { DevApi } from "./use";
import { Choice, Field, Section, Text } from "./parts";
import s from "./devplan.module.css";

const pairs = <T extends string | number>(list: readonly T[],
  label: (v: T) => string): [string, string][] =>
  list.map((v) => [String(v), label(v)]);

/** Goals: each with its status; a new goal while the plan is open. */
export function GoalsSection(p: { o: DevApi; plan: Plan; edit: boolean }) {
  const { o, plan, edit } = p;
  const { say } = o;
  const [title, setTitle] = useState("");
  const [measure, setMeasure] = useState("");
  const [target, setTarget] = useState("");
  const add = (): void => {
    if (o.act({ kind: "goal", personId: plan.personId,
      title: title.trim(), measure: measure.trim(), target },
    say("goalAdded"))) {
      setTitle(""); setMeasure(""); setTarget("");
    }
  };
  const goalWord = (v: string): string =>
    say(`g_${v.replace(/-/g, "_")}` as "g_on_track");
  return (
    <Section title={say("goals")} id="dp-goals">
      {plan.goals.length === 0 ? <p className={s.muted}>{say("noGoals")}</p>
        : (
          <ul className={s.list}>
            {plan.goals.map((g) => (
              <li key={g.id} className={s.item}>
                <span className={s.head}>{g.title}</span>
                <span className={s.muted}>{g.measure}</span>
                <span className={s.muted}>{say("target")}: {o.day(g.target)}
                </span>
                {edit ? (
                  <Choice label={say("status")} value={g.status}
                    options={pairs(GOAL_STATUSES, goalWord)}
                    onChange={(v) => o.act({ kind: "goal-status",
                      personId: plan.personId, goalId: g.id,
                      status: v as "on-track" }, say("statusSet"))} />
                ) : <span>{say("status")}: {goalWord(g.status)}</span>}
              </li>))}
          </ul>)}
      {edit && (
        <Card variant="flat" pad="md" container
          className={s.form}>
          <Text label={say("goalTitle")} value={title} onChange={setTitle} />
          <Text label={say("measure")} value={measure}
            onChange={setMeasure} />
          <Text label={say("target")} value={target} onChange={setTarget}
            type="date" />
          <Button variant="primary" onClick={add}>{say("addGoal")}</Button>
        </Card>)}
    </Section>
  );
}

/** Skills to grow, with the target level (the company's own list). */
export function SkillsSection(p: { o: DevApi; plan: Plan; edit: boolean }) {
  const { o, plan, edit } = p;
  const { say } = o;
  const [skill, setSkill] = useState("");
  const [level, setLevel] = useState("2");
  const free = o.skills.filter((x) => !plan.skills.some((k) =>
    k.skillId === x.id));
  const pick = skill === "" ? free[0]?.id ?? "" : skill;
  const add = (): void => {
    if (o.act({ kind: "skill", personId: plan.personId, skillId: pick,
      level: Number(level) as 2 }, say("skillAdded"))) setSkill("");
  };
  return (
    <Section title={say("skills")} id="dp-skills">
      {plan.skills.length === 0 ? <p className={s.muted}>
        {say("noSkills")}</p> : (
        <ul className={s.list}>
          {plan.skills.map((k) => (
            <li key={k.id} className={s.item}>
              <span className={s.head}>{o.skillName(k.skillId)}</span>
              <span className={s.muted}>{say("targetLevel")}: {say("level",
                { n: k.level })}</span>
            </li>))}
        </ul>)}
      {edit && free.length > 0 && (
        <Card variant="flat" pad="md" container
          className={s.form}>
          <Choice label={say("skill")} value={pick} onChange={setSkill}
            options={free.map((x) => [x.id, x.name] as const)} />
          <Choice label={say("targetLevel")} value={level}
            onChange={setLevel} options={pairs(LEVELS, (n) =>
              say("level", { n }))} />
          <Button variant="primary" onClick={add}>{say("addSkill")}</Button>
        </Card>)}
    </Section>
  );
}

/** Dated actions: a course, mentoring or a stretch assignment. */
export function ActionsSection(p: { o: DevApi; plan: Plan; edit: boolean }) {
  const { o, plan, edit } = p;
  const { say } = o;
  const [type, setType] = useState<string>("course");
  const [title, setTitle] = useState("");
  const [provider, setProvider] = useState("");
  const [start, setStart] = useState("");
  const [due, setDue] = useState("");
  const add = (): void => {
    if (o.act({ kind: "action", personId: plan.personId,
      type: type as "course", title: title.trim(),
      provider: provider.trim(), start, due }, say("actionAdded"))) {
      setTitle(""); setProvider(""); setStart(""); setDue("");
    }
  };
  const typeWord = (v: string): string => say(`t_${v}` as "t_course");
  const statusWord = (v: string): string =>
    say(`a_${v.replace(/-/g, "_")}` as "a_planned");
  return (
    <Section title={say("actions")} id="dp-actions">
      {plan.actions.length === 0 ? <p className={s.muted}>
        {say("noActions")}</p> : (
        <ul className={s.list}>
          {plan.actions.map((a) => (
            <li key={a.id} className={s.item}>
              <span className={s.muted}>{typeWord(a.type)}</span>
              <span className={s.head}>{a.title}</span>
              <span className={s.muted}>{a.provider}</span>
              <span className={s.muted}>{o.day(a.start)} to {o.day(a.due)}
              </span>
              {edit ? (
                <Choice label={say("status")} value={a.status}
                  options={pairs(ACTION_STATUSES, statusWord)}
                  onChange={(v) => o.act({ kind: "action-status",
                    personId: plan.personId, actionId: a.id,
                    status: v as "planned" }, say("statusSet"))} />
              ) : <span>{say("status")}: {statusWord(a.status)}</span>}
            </li>))}
        </ul>)}
      {edit && (
        <Card variant="flat" pad="md" container
          className={s.form}>
          <Choice label={say("actType")} value={type} onChange={setType}
            options={pairs(ACTION_TYPES, typeWord)} />
          <Text label={say("actTitle")} value={title} onChange={setTitle} />
          <Text label={say("provider")} value={provider}
            onChange={setProvider} />
          <Text label={say("start")} value={start} onChange={setStart}
            type="date" />
          <Text label={say("due")} value={due} onChange={setDue}
            type="date" />
          <Button variant="primary" onClick={add}>{say("addAction")}</Button>
        </Card>)}
    </Section>
  );
}

/** Progress check-ins, recorded once both have signed off. */
export function ChecksSection(p: { o: DevApi; plan: Plan; edit: boolean;
  locked: boolean }) {
  const { o, plan, edit, locked } = p;
  const { say } = o;
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<string>("on-track");
  const [goal, setGoal] = useState("");
  const checkWord = (v: string): string =>
    say(`c_${v.replace(/-/g, "_")}` as "c_done");
  const add = (): void => {
    if (o.act({ kind: "checkin", personId: plan.personId, note: note.trim(),
      status: status as "done", goalId: goal === "" ? null : goal },
    say("checkAdded"))) {
      setNote(""); setGoal("");
    }
  };
  const goalTitle = (id: string | null): string => id === null
    ? say("anyGoal") : plan.goals.find((g) => g.id === id)?.title ?? "";
  return (
    <Section title={say("checkins")} id="dp-checks">
      {!locked ? <p className={s.muted}>{say("checkHint")}</p> : null}
      {plan.checks.length === 0 ? <p className={s.muted}>
        {say("noChecks")}</p> : (
        <ul className={s.list}>
          {[...plan.checks].reverse().map((c) => (
            <li key={c.id} className={s.item}>
              <span className={s.muted}>{o.day(c.on)} · {o.name(c.by)}
              </span>
              <span className={s.head}>{checkWord(c.status)}</span>
              <span className={s.muted}>{goalTitle(c.goalId)}</span>
              <span>{c.note}</span>
            </li>))}
        </ul>)}
      {edit && locked && (
        <Card variant="flat" pad="md" container
          className={s.form}>
          <Field label={say("note")}>
            <textarea value={note} onChange={(e) => setNote(e.target.value)}
              rows={3} />
          </Field>
          <Choice label={say("checkStatus")} value={status}
            onChange={setStatus} options={pairs(CHECK_STATUSES, checkWord)} />
          <Choice label={say("forGoal")} value={goal} onChange={setGoal}
            blank={say("anyGoal")}
            options={plan.goals.map((g) => [g.id, g.title] as const)} />
          <Button variant="primary" onClick={add}>{say("addCheck")}</Button>
        </Card>)}
    </Section>
  );
}
