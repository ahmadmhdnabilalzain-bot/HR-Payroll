import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import b from "../../ui/button.module.css";
import { Card, SectionHeader, StatTile, StatusChip } from "../../ui/kit";
import { Bar, Page, Problems } from "../parts";
import { staffOf } from "../people";
import s from "../engage.module.css";
import { canSeeResults, choiceValid, pollPhase, pollResults } from "./model";
import {
  audienceLabel, canSeePoll, inAudience, KIND_WORD, PHASE_WORD,
  type PollsCtx, usePolls,
} from "./pollView";
import type { Poll, PollPhase } from "./types";

/**
 * `#/engage/poll/<id>`: one poll. Its question and options; a vote form
 * when the viewer is asked, the poll is open and they have not voted;
 * the results when the viewer may see them (and not before enough have
 * voted); and, for HR on a named poll, who has voted (never what).
 */
export function PollPage(p: { id: string }) {
  const x = usePolls();
  const def = x.polls.defs[p.id];
  if (def === undefined || !canSeePoll(x, def)) {
    return <PollMissing x={x} />;
  }
  const phase = pollPhase(def, x.today);
  const voters = x.polls.voted[def.id] ?? [];
  const voted = voters.includes(x.me);
  const eligible = inAudience(x.d, def, x.me);
  const res = pollResults(def, x.polls.votes[def.id] ?? []);
  // Results and the who-voted list appear only once the poll is closed,
  // so a live tally cannot be differenced against the voter list.
  const shows = phase === "closed" &&
    canSeeResults(def, { me: x.me, reader: x.reader }, voted);
  const asked = staffOf(x.d).filter((m) => inAudience(x.d, def, m.id));
  const { say, lang } = x;
  return (
    <Page id="pl-poll" title={def.question} lede={say("pl.line", {
      who: audienceLabel(x, def.audience),
      from: formatDate(def.opensOn, lang), to: formatDate(def.closesOn, lang),
    })} back={{ label: say("pl.allPolls"), href: hrefOf("engage", "polls") }}
    actions={<Manage x={x} def={def} phase={phase} />}>
      <ul className={s.strip}>
        <li><StatTile flat label={say("pl.status")}
          value={say(PHASE_WORD[phase])} /></li>
        <li><StatTile flat label={say("pl.bd.kind")}
          value={say(KIND_WORD[def.kind])} /></li>
        <li><StatTile flat label={say("pl.asked")} value={asked.length} /></li>
        <li><StatTile flat label={say("pl.in")} value={voters.length} /></li>
        <li><StatTile flat label={say("pl.opens")}
          value={formatDate(def.opensOn, lang)} /></li>
        <li><StatTile flat label={say("pl.closes")}
          value={formatDate(def.closesOn, lang)} /></li>
      </ul>
      <p className={s.basis}>{def.anonymous ? say("pl.anonNote")
        : say("pl.namedNote")}</p>
      <Notice x={x} def={def} phase={phase} voted={voted}
        eligible={eligible} />
      {phase === "open" && eligible && !voted && x.canVote &&
        <VoteForm def={def} x={x} />}
      {shows ? (
        <Card as="section" labelledBy="pl-res" pad="md">
          <div className={s.section}>
            <SectionHeader id="pl-res" title={say("pl.results")} />
            {res.counts === null ? (
              <p className={s.meta}>{say("pl.resultsAt",
                { n: res.min, total: res.total })}</p>
            ) : (
              <ul className={s.list}>
                {res.counts.map((c) => (
                  <li key={c.option}>
                    <Bar label={c.option} value={c.n} of={res.total}
                      text={say("pl.count", {
                        n: c.n, total: res.total })} />
                  </li>))}
              </ul>)}
          </div>
        </Card>
      ) : <p className={s.basis}>{say("pl.resultsPrivate")}</p>}
      {!def.anonymous && x.hr && phase === "closed" && (
        <Card as="section" labelledBy="pl-who" pad="md">
          <div className={s.section}>
            <SectionHeader id="pl-who" title={say("pl.whoVoted")} />
            <p className={s.meta}>{say("pl.whoNote")}</p>
            <ul className={s.list}>
              {asked.map((m) => {
                const did = voters.includes(m.id);
                return (
                  <li key={m.id}>{x.nameOf(m.id)}{" "}
                    <StatusChip tone={did ? "attention" : "neutral"}>
                      {did ? say("pl.did") : say("pl.notYet")}
                    </StatusChip></li>);
              })}
            </ul>
          </div>
        </Card>
      )}
    </Page>
  );
}

/** Says where the poll stands, for the viewer, in one line. */
function Notice(p: { x: PollsCtx; def: Poll; phase: PollPhase;
  voted: boolean; eligible: boolean }) {
  const { x, def, phase } = p;
  let text: string | null = null;
  if (phase === "draft") text = x.say("pl.draftNote");
  else if (phase === "scheduled") text = x.say("pl.opensOn",
    { date: formatDate(def.opensOn, x.lang) });
  else if (phase === "closed") text = x.say("pl.closedOn",
    { date: formatDate(def.closesOn, x.lang) });
  else if (p.voted) text = x.say("pl.thanks");
  else if (!p.eligible) text = x.say("pl.notAsked");
  else if (!x.canVote) text = x.say("pl.readOnly");
  return text === null ? null : <p className={s.meta} role="status">
    {text}</p>;
}

/** Single: one button is chosen (aria-pressed). Multi: checkboxes. */
function VoteForm(p: { def: Poll; x: PollsCtx }) {
  const { def, x } = p;
  const { say } = x;
  const [pick, setPick] = useState<string[]>([]);
  const [bad, setBad] = useState<string[]>([]);
  const toggle = (o: string): void => {
    if (def.kind === "single") {
      setPick([o]);
      return;
    }
    setPick(pick.includes(o) ? pick.filter((y) => y !== o)
      : [...pick, o]);
  };
  const send = (): void => {
    if (!choiceValid(def, pick)) {
      setBad([say(def.kind === "single" ? "pl.pickOne" : "pl.pickSome")]);
      return;
    }
    setBad([]);
    x.act({ type: "poll-vote", pollId: def.id, by: x.me,
      choice: [...pick].sort(), today: x.today }, "pl.toast.voted");
  };
  return (
    <Card as="section" labelledBy="pl-vote" pad="md">
      <div className={s.section}>
        <SectionHeader id="pl-vote" title={say("pl.options")} />
        <p className={s.meta}>{say(KIND_WORD[def.kind])}</p>
        {def.kind === "single" ? (
          <div className={s.scale} role="group" aria-label={def.question}>
            {def.options.map((o) => {
              const on = pick.includes(o);
              return (
                <button key={o} type="button" aria-pressed={on}
                  className={`${b.btn} ${on ? b.primary : b.secondary}`}
                  onClick={() => toggle(o)}>{o}</button>);
            })}
          </div>
        ) : (
          <div className={s.form}>
            {def.options.map((o) => (
              <label key={o} className={s.check}>
                <input type="checkbox" checked={pick.includes(o)}
                  onChange={() => toggle(o)} />
                <span>{o}</span>
              </label>))}
          </div>
        )}
        <Problems list={bad} />
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={send}>{say("pl.vote")}</button>
        </div>
      </div>
    </Card>
  );
}

/** The way to the builder: edit a draft, manage a sent poll. */
function Manage(p: { x: PollsCtx; def: Poll; phase: PollPhase }) {
  const { x, def, phase } = p;
  if (!x.canBuild || phase === "closed") return null;
  return (
    <a className={`${b.btn} ${b.secondary}`}
      href={hrefOf("engage", "poll-builder", def.id)}>
      {x.say(def.status === "draft" ? "pl.edit" : "pl.manage")}</a>
  );
}

/** A poll the viewer may not open, or that does not exist. */
export function PollMissing(p: { x: PollsCtx }) {
  const { say } = p.x;
  return (
    <Page id="pl-na" title={say("pl.na.title")} lede={say("pl.na.lede")}
      back={{ label: say("pl.allPolls"), href: hrefOf("engage", "polls") }}>
      <p><a className={`${b.btn} ${b.secondary}`}
        href={hrefOf("engage", "polls")}>{say("pl.allPolls")}</a></p>
    </Page>
  );
}
