import { useState } from "react";
import b from "../../ui/button.module.css";
import { mayAct } from "./access";
import { checkClash } from "./clash";
import { clashRulesOf, addDaysIso } from "./source";
import { candidatesFor, gigsOf, optedIn, requestsFor, sharedSkills,
  skillsOf, type Candidate, type Gig } from "./skills";
import { Empty } from "../../ui/templates";
import { SampleEmpty } from "../../ux/flow/SampleEmpty";
import { Basis, ClashNotes, Page, Pill, useAct, useOps } from "./ui";
import s from "./ops.module.css";
import { theEmployer } from "../../tenant/say";

const STATE_WORD = { suggested: "Suggested from your records",
  confirmed: "Confirmed", edited: "Edited by you",
  typed: "Added by you" } as const;

const STATUS_WORD: Record<Candidate["status"], string> = {
  none: "Not asked", asked: "Asked, waiting", yes: "Said yes",
  unavailable: "Not available for this one" };

/**
 * `#/intel/skills` (My skills for everyone, the team's for managers and
 * HR). Skills are the person's own to confirm; the matcher reaches only
 * people who opted in, and only a "Yes" puts them on a gig.
 */
export function SkillsPage() {
  const c = useOps();
  const office = c.viewer.role === "hr" || c.viewer.role === "gm" ||
    c.viewer.role === "manager";
  const confirmed = skillsOf(c, c.viewer.me)
    .filter((r) => r.state !== "suggested").length;
  return (
    <Page id="intel-skills" title={office ? "Skills and gigs" : "My skills"}
      state={{ word: `${String(confirmed)} confirmed`,
        tone: confirmed > 0 ? "success" : "neutral" }}
      lede="Skills come from your own records as suggestions. You confirm,
        change or remove each one, and you choose whether others can use
        them for short internal projects.">
      <Mine />
      {office && <Team />}
      <Basis>Read from: the skill matrix (years in {theEmployer()}), training
        done and your own goals. Nothing is taken from outside the app, and
        nothing about health, religion, nationality or union is ever
        derived. Withdraw your consent at any time and your skills leave
        every match.</Basis>
    </Page>
  );
}

function Mine() {
  const c = useOps();
  const act = useAct();
  const me = c.viewer.me;
  const can = mayAct(c.viewer);
  const [typed, setTyped] = useState("");
  const on = optedIn(c, me);
  const rows = skillsOf(c, me);
  const asks = requestsFor(c, me);
  const set = (key: string, name: string, level: number | null,
    said: string): void => act.log({ kind: "skill-set", employeeId: me,
    skillId: key, level, name }, said);
  return (
    <section className={s.section} aria-labelledby="sk-mine">
      <h2 className={s.h2} id="sk-mine">Your skills</h2>
      <label className={s.check}>
        <input type="checkbox" checked={on} disabled={!can}
          onChange={(e) => act.log({ kind: "skill-opt", employeeId: me,
            optIn: e.target.checked }, e.target.checked
            ? "You opted in: your confirmed skills can be matched."
            : "You opted out: your skills leave every match.")} />
        Let managers and HR use my confirmed skills to suggest me for short
        internal projects
      </label>
      <ul className={s.list} aria-label="Your skills">
        {rows.map((r) => (
          <li key={r.key} className={s.card}>
            <div className={s.cardHead}>
              <strong>{r.name}</strong>
              <Pill>{STATE_WORD[r.state]}</Pill>
            </div>
            <p className={s.meta}>Level {r.level} of 4. {r.source}.</p>
            {can && (
              <div className={s.actions}>
                {r.state === "suggested" && (
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    onClick={() => set(r.key, r.name, r.level,
                      "Skill confirmed.")}>Confirm</button>)}
                <label className={s.field}>
                  <span className="visually-hidden">Level of {r.name}</span>
                  <select className={s.input} value={r.level}
                    onChange={(e) => set(r.key, r.name,
                      Number(e.target.value), "Level changed.")}>
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>Level {n}</option>))}
                  </select></label>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => set(r.key, r.name, null,
                    "Skill removed.")}>Remove</button>
              </div>)}
          </li>))}
        {rows.length === 0 && <li className={s.muted}>No skills yet.</li>}
      </ul>
      {can && (
        <div className={s.row}>
          <label className={s.field}><span>Add a skill of your own</span>
            <input className={s.input} value={typed}
              onChange={(e) => setTyped(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={typed.trim() === ""}
            onClick={() => { set(`typed:${typed.trim()}`, typed.trim(), 2,
              "Skill added."); setTyped(""); }}>Add skill</button>
        </div>)}
      {asks.length > 0 && (
        <>
          <h3 className={s.groupTitle}>Asks for you</h3>
          <ul className={s.list}>
            {asks.map((g) => (
              <li key={g.id} className={s.card}>
                <strong>{g.title}</strong>
                <p className={s.meta}>{`${c.name(g.postedBy)} asks for ` +
                  `${String(g.days)} days between ${g.from} and ${g.to}.`}
                </p>
                <div className={s.actions}>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    onClick={() => act.log({ kind: "gig-answer", gigId: g.id,
                      employeeId: me, yes: true }, "You said yes.")}>
                    Yes, I can</button>
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => act.log({ kind: "gig-answer", gigId: g.id,
                      employeeId: me, yes: false }, "Answer sent.")}>
                    Not this time</button>
                </div>
              </li>))}
          </ul>
        </>)}
    </section>
  );
}

function Team() {
  const c = useOps();
  const people = c.viewer.role === "manager"
    ? c.staff.filter((p) => c.viewer.reports.has(p.id)) : c.staff;
  const catalogue = c.d.talent.skills();
  const [find, setFind] = useState(catalogue[0]?.id ?? "");
  const holders = people.map((p) => ({ p, opted: optedIn(c, p.id),
    got: sharedSkills(c, p.id).find((x) => x.key === find) }));
  return (
    <>
      <section className={s.section} aria-labelledby="sk-find">
        <h2 className={s.h2} id="sk-find">Who has a skill</h2>
        <label className={s.field}><span>Skill</span>
          <select className={s.input} value={find}
            onChange={(e) => setFind(e.target.value)}>
            {catalogue.map((k) => (
              <option key={k.id} value={k.id}>{k.name}</option>))}
          </select></label>
        <ul className={s.list} aria-label="People with this skill">
          {holders.filter((h) => h.got !== undefined).map((h) => (
            <li key={h.p.id} className={s.card}>
              <strong>{h.p.name.en}</strong>
              <p className={s.meta}>Level {h.got?.level} of 4, confirmed by
                {" "}them.</p>
            </li>))}
          {holders.every((h) => h.got === undefined) && (
            <li><Empty compact title="No one has confirmed this skill"
              why={`${String(holders.filter((h) => !h.opted).length)} of ` +
                `${String(holders.length)} have not opted in.`} /></li>)}
        </ul>
      </section>
      <Gigs />
    </>
  );
}

function Gigs() {
  const c = useOps();
  const act = useAct();
  const can = mayAct(c.viewer);
  const catalogue = c.d.talent.skills();
  const [title, setTitle] = useState("");
  const [need, setNeed] = useState<string[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [days, setDays] = useState("3");
  const gigs = gigsOf(c);
  const warn = from === "" ? [] : checkClash({ date: from, kind: "deadline" },
    clashRulesOf(c));
  const post = (): void => {
    const gigId = act.nextId("gig");
    act.log({ kind: "gig-post", gigId, title: title.trim(), skills: need,
      days: Math.max(1, Number(days) || 1), from, to: to === "" ? from
        : to }, "Gig posted.");
    setTitle(""); setNeed([]); setFrom(""); setTo("");
  };
  return (
    <section className={s.section} aria-labelledby="sk-gigs">
      <h2 className={s.h2} id="sk-gigs">Internal gigs</h2>
      <p className={s.muted}>A short project that needs a few days of
        someone's time. The list shows only people who opted in, whose
        confirmed skills fit and who are free in the window.</p>
      {can && (
        <div className={s.form}>
          <label className={s.field}><span>Project</span>
            <input className={s.input} value={title}
              onChange={(e) => setTitle(e.target.value)} /></label>
          <fieldset className={s.group}>
            <legend className={s.groupTitle}>Skills it needs</legend>
            <ul className={s.names}>
              {catalogue.map((k) => (
                <li key={k.id}><label className={s.check}>
                  <input type="checkbox" checked={need.includes(k.id)}
                    onChange={(e) => setNeed(e.target.checked
                      ? [...need, k.id] : need.filter((x) => x !== k.id))} />
                  {k.name}</label></li>))}
            </ul>
          </fieldset>
          <div className={s.row}>
            <label className={s.field}><span>From</span>
              <input type="date" className={s.input} value={from}
                onChange={(e) => { setFrom(e.target.value);
                  if (to === "") setTo(addDaysIso(e.target.value, 4)); }} />
            </label>
            <label className={s.field}><span>To</span>
              <input type="date" className={s.input} value={to}
                onChange={(e) => setTo(e.target.value)} /></label>
            <label className={s.field}><span>Days of work</span>
              <input type="number" min={1} className={s.input} value={days}
                onChange={(e) => setDays(e.target.value)} /></label>
          </div>
          <ClashNotes warnings={warn} name={c.name} />
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={title.trim() === "" || need.length === 0 ||
              from === ""} onClick={post}>Post the gig</button>
        </div>)}
      <ul className={s.list} aria-label="Gigs">
        {gigs.map((g) => <GigCard key={g.id} g={g} can={can} />)}
        {gigs.length === 0 && <li><SampleEmpty kind="gigs" compact
          title="No gigs posted" /></li>}
      </ul>
    </section>
  );
}

function GigCard(p: { g: Gig; can: boolean }) {
  const c = useOps();
  const act = useAct();
  const names = c.d.talent.skills();
  const cands = candidatesFor(c, p.g);
  const word = (k: string): string => names.find((x) => x.id === k)?.name ??
    k;
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>{p.g.title}</h3>
        <Pill>{`${p.g.from} to ${p.g.to}, ${String(p.g.days)} days`}</Pill>
      </div>
      <p className={s.meta}>Needs: {p.g.skills.map(word).join(", ")}.</p>
      <ul className={s.list} aria-label={`Suggested for ${p.g.title}`}>
        {cands.map((x) => (
          <li key={x.employeeId} className={s.cardHead}>
            <span>{c.name(x.employeeId)}
              <span className={s.meta}>{` fits ${String(x.fit)} of ` +
                `${String(p.g.skills.length)}: ${x.matched.map(word)
                  .join(", ")}`}</span></span>
            <span className={s.actions}>
              <Pill>{STATUS_WORD[x.status]}</Pill>
              {p.can && x.status === "none" && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => act.log({ kind: "gig-ask", gigId: p.g.id,
                    employeeId: x.employeeId }, "Request sent.")}>
                  Ask {c.name(x.employeeId).split(" ")[0]}</button>)}
            </span>
          </li>))}
        {cands.length === 0 && (
          <li><Empty compact title="No one who opted in fits yet" /></li>)}
      </ul>
    </li>
  );
}
