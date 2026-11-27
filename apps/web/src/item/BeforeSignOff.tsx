import { decisionsFor } from "../demo/approvals";
import {
  approvalBlockedBy,
  isBlocking,
  openIssues,
  runApprovalId,
} from "../demo/derive";
import type { Issue } from "../demo/data/types";
import { useDemo } from "../demo/state";
import { issueSince } from "./since";
import { formatDayMonth } from "../i18n/format";
import { useMaskText } from "../ui/mask";
import { StatusPill } from "../ui/templates";
import { issueItemId } from "./ids";
import { ItemLink } from "./ItemLink";
import { NudgeHr } from "./NudgeHr";
import s from "./before.module.css";

/**
 * "Before sign-off" as a list where every line opens its item page
 * (owner's verdict, points 18 and 19). Routed by who acts: the GM sees
 * what blocks or needs the GM as actions, and HR's fixes as a quiet
 * "HR is fixing" list (names, since when, Nudge HR); HR sees its own
 * fixes first. The counts are the shared ones: this is a view.
 */
export function BeforeSignOff(p: { id?: string }) {
  const { data, state } = useDemo();
  const mask = useMaskText();
  if (state.role !== "gm" && state.role !== "hr") return null;
  const gm = state.role === "gm";
  const issues = openIssues(data, state);
  const hrName = data.employee(data.people.personas().hrId).name.en;
  const since = (i: Issue): string =>
    formatDayMonth(issueSince(i, data), "en");
  const mine = gm ? decisionsFor(data, state) : [];
  const run = runApprovalId(data);
  const held = approvalBlockedBy(data, state).length > 0;
  const id = p.id ?? "before-signoff";
  return (
    <section className={s.panel} aria-labelledby={id}>
      <h2 id={id} className={s.title}>Before sign-off</h2>
      {gm && (
        <>
          <h3 className={s.sub}>{`Needs you: ${mine.length + (held &&
            run !== null ? 1 : 0)}`}</h3>
          <ul className={s.list}>
            {held && run !== null && (
              <li className={s.row}>
                <ItemLink type="decision" id={run} className={s.link}>
                  October pay run</ItemLink>
                <span className={s.meta}>Reaches you once HR has fixed
                  the bank details</span>
              </li>
            )}
            {mine.map((a) => (
              <li key={a.id} className={s.row}>
                <ItemLink type="decision" id={a.id} className={s.link}>
                  {a.title.en}</ItemLink>
                <span className={s.meta}>{a.employeeId === null ? ""
                  : data.employee(a.employeeId).name.en}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <h3 className={s.sub}>{gm ? `HR is fixing: ${issues.length}`
        : `Yours to fix: ${issues.length}`}</h3>
      {issues.length === 0 ? (
        <p className={s.meta}>Nothing open.</p>
      ) : (
        <ul className={s.list}>
          {issues.map((i) => (
            <li key={i.id} className={s.row}>
              <span className={s.main}>
                <ItemLink type="pay-issue" id={issueItemId(i)}
                  className={s.link}>{i.title.en}</ItemLink>
                <span className={s.meta}>{[i.employeeId === null ? null
                  : data.employee(i.employeeId).name.en,
                `${gm ? `${hrName} since` : "since"} ${since(i)}`]
                  .filter(Boolean).join(" · ")}</span>
                {!gm && <span className={s.meta}>
                  {mask(i.suggestedFix.en)}</span>}
              </span>
              <span className={s.end}>
                <StatusPill tone={isBlocking(i) ? "stop" : "warn"}>
                  {isBlocking(i) ? "Stops pay" : "To check"}</StatusPill>
                {gm && <NudgeHr issue={i} />}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
