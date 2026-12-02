import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import {
  Card, SectionHeader, StatTile, StatusChip, type KitTone,
} from "../../ui/kit";
import {
  CircleAlert, Clock, ScrollText, ShieldCheck,
} from "../../ui/kit/icons";
import { addDaysIso, useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, useDo } from "../ui";
import { gapDoc } from "./doc";
import { AllExplain, GapExplain } from "./Explain";
import { IDEA, NOT_BUILT, picture, stateOf, type Gap } from "./model";
import { linesOf } from "./parts";
import css from "./policygap.module.css";
import { useWords, type Say } from "./words";

/**
 * `#/desk/policy-gap`: each written policy line beside what the
 * company's own records show, and the difference. HR marks a difference
 * reviewed, or books a task. Differences to review, never findings, no
 * legal conclusion, no score of anyone. Nothing is changed in a record.
 */
export function Gaps(p: { rest: string[] }) {
  const c = useDeskLite();
  const { state } = useDemo();
  const say = useWords();
  const pic = picture(c, state);
  const [id] = p.rest;
  const shown = id === undefined ? pic.gaps
    : pic.gaps.filter((g) => g.id === id);
  const [why, setWhy] = useState<Gap | null>(null);
  const [all, setAll] = useState(false);
  return (
    <Page id="policy-gap" title={say("page.title")} lede={say("page.lede")}
      state={pic.toReview > 0 ? { word: say("state.review",
        { n: pic.toReview }), tone: "warning" }
        : { word: say("state.nothing"), tone: "success" }}
      {...(id === undefined ? {} : { back: {
        label: say("page.title"), href: hrefOf("desk", "policy-gap") } })}
      actions={<DownloadDoc filename="policy-against-practice"
        doc={() => gapDoc(pic, c.asOf)} />}>
      <div className={css.totals}>
        <StatTile flat icon={ScrollText} label={say("strip.read")}
          value={pic.gaps.length} />
        <StatTile flat icon={CircleAlert} label={say("strip.diff")}
          value={pic.gaps.filter((g) => g.differences > 0).length} />
        <StatTile flat icon={Clock} tone="attention"
          label={say("strip.review")} value={pic.toReview} />
        <StatTile flat icon={ShieldCheck} tone="positive"
          label={say("strip.done")} value={pic.done} />
      </div>
      <p><button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => setAll(true)}>{say("btn.whyAll")}</button></p>
      <ul className={css.list} aria-label={say("list.label")}>
        {shown.map((g) => <Row key={g.id} g={g} say={say}
          onWhy={() => setWhy(g)} />)}
      </ul>
      <Card as="section" ariaLabel={say("nb.title")}>
        <SectionHeader title={say("nb.title")} />
        <ul className={css.lines}>{NOT_BUILT.map((k) => (
          <li key={k}>{say(`nb.${k}`)}</li>))}</ul>
      </Card>
      <Basis>{say("basis")}</Basis>
      <GapExplain gap={why} onClose={() => setWhy(null)} />
      <AllExplain open={all} pic={pic} onClose={() => setAll(false)} />
    </Page>
  );
}

const STATE_WORD = { "to-review": "state.toReview",
  reviewed: "state.reviewed", task: "state.task" } as const;

function Row(p: { g: Gap; say: Say; onWhy(): void }) {
  const { g, say } = p;
  const c = useDeskLite();
  const act = useDo();
  const l = linesOf(say, g);
  const st = stateOf(g);
  const word = st === "none" ? say("state.empty")
    : st === "clear" ? say("state.clear") : say(STATE_WORD[
      g.review === "none" ? "to-review" : g.review]);
  const data = { n: g.differences };
  const rv = g.review === "none" ? "to-review" : g.review;
  const tone: KitTone = st === "none" ? "neutral"
    : st === "clear" ? "positive"
      : rv === "to-review" ? "attention"
        : rv === "task" ? "info" : "positive";
  return (
    <Card as="li" container>
      <SectionHeader
        title={(
          <a href={itemHref("desk", deskItemId("policy-gap", g.id))}>
            {l.name}</a>)}
        action={<StatusChip tone={tone}>{word}</StatusChip>} />
      <ul className={css.lines}>
        <li><span className={css.label}>{say("row.policy")}: </span>
          {l.policy}</li>
        <li><span className={css.label}>{say("row.where")}: </span>
          {l.where}</li>
        <li><span className={css.label}>{say("row.practice")}: </span>
          {g.n === 0 && g.skipped === 0 ? say("row.none")
            : l.practice}</li>
        <li><span className={css.label}>{say("row.diff")}: </span>
          {l.diff}</li>
      </ul>
      <div className={css.actions}>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          aria-label={`${say("btn.why")}: ${l.name}`}
          onClick={p.onWhy}>{say("btn.why")}</button>
        <a className={`${b.btn} ${b.secondary}`} href={g.link}
          aria-label={`${say("btn.records")}: ${l.name}`}>
          {say("btn.records")}</a>
        {g.review === "to-review" && (
          <>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              aria-label={`${say("btn.reviewed")}: ${l.name}`}
              onClick={() => act.log({ idea: IDEA, kind: "gap-reviewed",
                ref: g.id, data }, say("toast.reviewed"))}>
              {say("btn.reviewed")}</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              aria-label={`${say("btn.task")}: ${l.name}`}
              onClick={() => act.book({ title: say("task.title",
                { what: l.name }), assigneeId: personFor(c.d, "hr"),
              dueDate: addDaysIso(c.asOf, 7), note: say("task.note") },
              { idea: IDEA, kind: "gap-task", ref: g.id, data },
              say("toast.task"))}>{say("btn.task")}</button>
          </>)}
      </div>
    </Card>
  );
}
