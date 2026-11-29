import { useState } from "react";
import b from "../../ui/button.module.css";
import { mayAct } from "./access";
import { bookedDone, risksOf, visibleRisks, type CapKind, type Risk }
  from "./busfactor";
import { Basis, Page, Pill, Strip, useAct, useOps } from "./ui";
import s from "./ops.module.css";

const KINDS: readonly { id: CapKind | "all"; label: string }[] = [
  { id: "all", label: "All" }, { id: "approval", label: "Approvals" },
  { id: "access", label: "System rights" }, { id: "skill", label: "Skills" },
  { id: "project", label: "Projects" }, { id: "role", label: "Roles" }];

const LEVEL = { uncovered: "No one covering", single: "One person",
  thin: "Two people" } as const;

/**
 * `#/intel/bus-factor`: who alone holds a skill, an approval or a
 * system right. Each row says what was read; the plan is a proposal
 * that becomes a task for the person named only when someone books it.
 */
export function BusFactorPage() {
  const c = useOps();
  const act = useAct();
  const [kind, setKind] = useState<CapKind | "all">("all");
  // Single-holder roles are many; they have their own tab, not "All".
  const every = visibleRisks(c, risksOf(c));
  const all = every.filter((r) => r.kind !== "role");
  const rows = kind === "role" ? every.filter((r) => r.kind === "role")
    : all.filter((r) => kind === "all" || r.kind === kind);
  const open = all.filter((r) => r.state === "open");
  const can = mayAct(c.viewer);
  return (
    <Page id="intel-bus" title="Bus-factor"
      lede="Who alone holds a skill, an approval or a system right, so you can
        train a second person before it matters. The list is about the
        capability, not about anyone's worth.">
      <Strip items={[["One person or none", all.filter((r) =>
        r.level !== "thin").length], ["Two people", all.filter((r) =>
        r.level === "thin").length], ["Plans booked", all.filter((r) =>
        r.state === "booked").length], ["Waiting for a plan",
        open.length]]} />
      <div className={s.actions} role="group" aria-label="Show">
        {KINDS.map((k) => (
          <button key={k.id} type="button" aria-pressed={kind === k.id}
            className={`${b.btn} ${kind === k.id ? b.primary
              : b.secondary}`} onClick={() => setKind(k.id)}>
            {k.label}</button>))}
      </div>
      <ul className={s.list} aria-label="Single points of failure">
        {rows.map((r) => (
          <Row key={r.id} r={r} can={can} done={bookedDone(c, r)}
            name={c.name}
            onBook={() => r.proposal !== null && act.book({
              title: r.proposal.title, assigneeId: r.proposal.successorId,
              dueDate: r.proposal.dueDate, note: r.proposal.note },
            (taskId) => ({ kind: "bf-book", capId: r.id,
              successorId: r.proposal!.successorId, taskId }),
            "Cross-training booked as a task.")}
            onDecline={() => act.log({ kind: "bf-decline", capId: r.id },
              "Plan declined.")} />))}
        {rows.length === 0 && (
          <li className={s.muted}>Nothing to show for this view.</li>)}
      </ul>
      <Basis>Read from: role profiles, the who-signs table and its
        delegates, the access list, the skill matrix and open tasks. Anyone
        on booked leave today does not count as covering. No message or
        document content is read, and no person is scored.</Basis>
    </Page>
  );
}

function Row(p: { r: Risk; can: boolean; done: boolean;
  name: (id: string) => string; onBook(): void; onDecline(): void }) {
  const r = p.r;
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>{r.label}</h2>
        <Pill strong={r.level !== "thin"}>{LEVEL[r.level]}</Pill>
      </div>
      <p className={s.meta}>
        {r.holders.length === 0 ? "Nobody holds it now." : `Held by ` +
          `${r.holders.map(p.name).join(", ")}.`} {r.basis}</p>
      {r.state === "booked" && (
        <p role="status">Plan booked as a task{p.done ? " (done)" : ""}.</p>)}
      {r.state === "declined" && <p className={s.meta}>Plan declined.</p>}
      {r.state === "open" && r.proposal !== null && (
        <>
          <p>{`Proposed: ${r.proposal.title}, for ${p.name(
            r.proposal.successorId)}, due ${r.proposal.dueDate}.`}</p>
          {p.can && (
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={p.onBook}>Book the plan</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={p.onDecline}>Decline</button>
            </div>)}
        </>)}
      {r.state === "open" && r.proposal === null && (
        <p className={s.meta}>No plan can be drafted: no one is free to
          train.</p>)}
    </li>
  );
}
