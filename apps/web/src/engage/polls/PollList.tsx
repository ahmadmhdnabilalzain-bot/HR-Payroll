import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import b from "../../ui/button.module.css";
import { Card, StatusChip } from "../../ui/kit";
import { RowChevron } from "../../ui/RowLink";
import { Page } from "../parts";
import s from "../engage.module.css";
import { pollPhase } from "./model";
import {
  audienceLabel, canSeePoll, inAudience, PHASE_WORD, type PollsCtx,
  usePolls,
} from "./pollView";
import type { Poll } from "./types";

const newest = (a: Poll, b: Poll): number =>
  b.opensOn.localeCompare(a.opensOn) || b.id.localeCompare(a.id);

/**
 * `#/engage/polls`: every poll the viewer may see, newest first. A row
 * opens the poll; an open poll the viewer is asked and has not answered
 * says "Vote now". HR starts a new poll in the builder.
 */
export function PollList() {
  const x = usePolls();
  const rows = Object.values(x.polls.defs)
    .filter((p) => canSeePoll(x, p)).sort(newest);
  return (
    <Page id="pl-list" title={x.say("pl.title")} lede={x.say("pl.lede")}
      back={{ label: x.say("pl.back"), href: hrefOf("engage") }}
      actions={x.canBuild ? <a className={`${b.btn} ${b.primary}`}
        href={hrefOf("engage", "poll-builder")}>{x.say("pl.new")}</a>
        : undefined}>
      {rows.length === 0 ? <p className={s.muted}>{x.say("pl.none")}</p>
        : (
          <ul className={s.list} aria-label={x.say("pl.title")}>
            {rows.map((p) => <Row key={p.id} x={x} poll={p} />)}
          </ul>)}
      <p className={s.basis}>{x.say("pl.basis")}</p>
    </Page>
  );
}

function Row(p: { x: PollsCtx; poll: Poll }) {
  const { x, poll } = p;
  const { say, lang } = x;
  const phase = pollPhase(poll, x.today);
  const voters = x.polls.voted[poll.id] ?? [];
  const voted = voters.includes(x.me);
  const voteNow = phase === "open" && !voted && x.canVote &&
    inAudience(x.d, poll, x.me);
  return (
    <li>
      <Card href={hrefOf("engage", "poll", poll.id)} pad="md"
        className={s.card}>
        <span className={s.cardHead}>
          <span className={s.cardTitle}>{poll.question}</span>
          <StatusChip tone={phase === "open" ? "attention" : "neutral"}>
            {say(PHASE_WORD[phase])}
          </StatusChip>
        </span>
        <span className={s.meta}>
          {say("pl.line", { who: audienceLabel(x, poll.audience),
            from: formatDate(poll.opensOn, lang),
            to: formatDate(poll.closesOn, lang) })}
          {" · "}{poll.anonymous ? say("pl.anon") : say("pl.named")}
        </span>
        <span className={s.meta}>
          {poll.status === "draft" ? say("pl.notSent")
            : say("pl.votes", { n: voters.length })}
          {voted ? ` · ${say("pl.voted")}`
            : voteNow ? ` · ${say("pl.voteNow")}` : ""}
          <RowChevron />
        </span>
      </Card>
    </li>
  );
}
