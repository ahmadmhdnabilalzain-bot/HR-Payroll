import {
  ALLOWANCE_TERMS,
  balanceFor,
  claimRefusal,
  DEPENDANTS,
  DEP_SEED_CLAIMS,
  FAMILY_RULES_NOTE,
  renewalsDue,
  sponsorBlockers,
  type AllowanceClaim,
} from "../data";
import { typedFils } from "../money";
import { useMemo, useState } from "react";
import { useDemo } from "../../../demo/state";
import { nextTaskId } from "../../../demo/tasks-state";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { Money } from "../../../ui/Money";
import { Empty, PageHead } from "../../../ui/templates";
import { canAct } from "../access";
import { Basis, Btn, Chip, Guard, Section, useDay } from "../parts";
import { ofKind, useIp } from "../store";
import s from "../ip.module.css";

/**
 * `#/intel-pay/dependants`: the register of dependants with their visa
 * and Emirates ID dates (also in the one expiry feed), renewals started
 * early as tasks that go to the PRO from the expiring-papers list, and
 * claims against the school and air-ticket allowances with the balance
 * left. An employee sees only their own family; HR sees all.
 */
export function Dependants() {
  return <Guard page="dependants"><Body /></Guard>;
}

function Body() {
  const ip = useIp();
  const { c, viewer, log, settings } = ip;
  const day = useDay();
  const { dispatch, state } = useDemo();
  const own = viewer.role === "employee";
  const sponsors = [...new Set(DEPENDANTS.map((x) => x.sponsorId))];
  const [pick, setPick] = useState(own ? viewer.me : sponsors[0]!);
  const sponsor = own ? viewer.me : pick;
  const mine = DEPENDANTS.filter((x) => x.sponsorId === sponsor);
  const claims: AllowanceClaim[] = useMemo(() => [...DEP_SEED_CLAIMS,
    ...ofKind(log, "dep-claim").map((e): AllowanceClaim => ({
      id: `ac-new-${String(e.seq)}`, sponsorId: e.sponsorId,
      depId: e.depId === "family" ? null : e.depId,
      allowance: e.allowance, amount: e.amount, on: e.on, note: e.note }))],
  [log]);
  const bal = balanceFor(c, sponsor, claims, ip.today);
  const due = renewalsDue(c, settings.renewalLeadDays, ip.today)
    .filter((x) => mine.some((m) => m.id === x.depId));
  const started = ofKind(log, "dep-renewal");
  const blockers = sponsorBlockers(c, ip.today);
  const hr = viewer.role === "hr" && canAct(viewer);
  const start = (depId: string, docKind: "visa" | "eid", label: string)
    : void => {
    const hrId = ip.data.people.personas().hrId;
    const taskId = nextTaskId(state);
    dispatch({ type: "task-assign", draft: { title: `Start renewal: ${
      label}`, assigneeId: hrId, assignerId: viewer.me, dueDate: ip.today,
    linkedTo: null, createdBy: viewer.me, createdOn: ip.today,
    note: "Share it with the PRO from the expiring papers list " +
      "(#/people/papers/expiring)." } });
    ip.step({ kind: "dep-renewal", depId, docKind, taskId },
      "Renewal task made. Share it with the PRO from the expiring papers");
  };
  const nBlock = own ? 0 : blockers.length;
  const word = nBlock > 0
    ? { word: `${String(nBlock)} stop${nBlock === 1 ? "" : "s"}`,
      tone: "warning" as const }
    : due.length > 0
      ? { word: `${String(due.length)} to renew` }
      : { word: "Up to date", tone: "success" as const };
  return (
    <section className={s.page} aria-labelledby="ip-dep">
      <PageHead id="ip-dep" title="Dependants and allowances"
        state={word}
        lede={`Family visas and Emirates IDs, and the school and air-ticket
          allowances, with the balance left. Renewals start ${String(
          settings.renewalLeadDays)} days before an expiry.`}
        actions={bal === null ? null : <DownloadDoc filename="dependants"
          doc={() => ({ kind: "report", title: "Dependants and allowances",
            sections: [{ table: { columns: ["Relation", "Visa ends",
              "Emirates ID ends"], rows: mine.map((x) => [x.relation,
              x.visaEndsOn, x.eidEndsOn]) } },
            { heading: "Allowances left", table: {
              columns: ["Allowance", "Left"],
              rows: [...bal.school.map((x) => [`School, ${x.name}`,
                { fils: x.left }]),
              ["Air tickets", `${String(bal.tickets.left)} of ${String(
                bal.tickets.allowed)}`]] } },
            { heading: "Basis", paragraphs: [FAMILY_RULES_NOTE] }] })} />} />
      {own ? null : (
        <div className={s.field}>
          <label htmlFor="ip-dep-who">Sponsor</label>
          <select id="ip-dep-who" className={s.select} value={pick}
            onChange={(e) => setPick(e.target.value)}>
            {sponsors.map((id) => <option key={id} value={id}>
              {ip.name(id)}</option>)}
          </select>
        </div>)}
      {!own && blockers.length > 0 ? (
        <div className={s.note} role="alert">
          <strong>Blocker</strong>
          <ul className={s.list}>{blockers.map((b) => (
            <li key={b.sponsorId}>{b.text}</li>))}</ul>
        </div>) : null}
      {mine.length === 0 ? <Empty compact title="No dependants are registered"
        why="Add them to the person's record to see visas and allowances."
      /> : (
        <Section id="ip-dep-reg" title="Register">
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="visually-hidden">Dependants</caption>
              <thead><tr><th scope="col">Dependant</th>
                <th scope="col">Visa ends</th>
                <th scope="col">Emirates ID ends</th>
                <th scope="col">Renewal starts</th></tr></thead>
              <tbody>
                {mine.map((x) => {
                  const rs = due.filter((r) => r.depId === x.id);
                  return (
                    <tr key={x.id}>
                      <td>{x.name} <Chip>{x.relation}</Chip></td>
                      <td>{day(x.visaEndsOn)}</td>
                      <td>{day(x.eidEndsOn)}</td>
                      <td>
                        {rs.map((r) => {
                          const done = started.find((e) => e.depId === x.id
                            && e.docKind === r.docKind);
                          return (
                            <div key={r.docKind} className={s.row}>
                              <span>{r.docKind === "visa" ? "Visa" : "ID"}:
                                {" "}{day(r.startOn)}{r.daysToStart > 0
                                  ? ` (in ${String(r.daysToStart)} days)`
                                  : ""}</span>
                              {done !== undefined ? <>
                                <Chip>Task made</Chip>
                                {hr ? <Btn label="Undo" onClick={() =>
                                  ip.undo(done.seq)} /> : null}</>
                                : hr ? <Btn label="Start now" onClick={() =>
                                  start(x.id, r.docKind, `${x.name}'s ${
                                    r.docKind === "visa" ? "residence visa"
                                      : "Emirates ID"}`)} /> : null}
                            </div>);
                        })}
                      </td>
                    </tr>);
                })}
              </tbody>
            </table>
          </div>
          <p className={s.muted}>The dates are also in the expiring papers
            list: <a href="#/people/papers/expiring">open it</a>.</p>
        </Section>)}
      {bal === null ? <Empty compact
        title="No allowance terms are entered for this person"
        why="The contract's school and air-ticket terms appear here."
      /> : <Allowances sponsor={sponsor} claims={claims}
        own={own} />}
      <Basis>{`${FAMILY_RULES_NOTE} Terms from the contract: ${
        ALLOWANCE_TERMS.find((t) => t.sponsorId === sponsor)?.clause
        ?? "none entered"}.`}</Basis>
    </section>
  );
}

function Allowances(p: { sponsor: string; claims: AllowanceClaim[];
  own: boolean }) {
  const ip = useIp();
  const day = useDay();
  const b = balanceFor(ip.c, p.sponsor, p.claims, ip.today)!;
  const [kind, setKind] = useState<"school" | "ticket">("school");
  const [child, setChild] = useState(b.school[0]?.depId ?? "");
  const [amt, setAmt] = useState("");
  const [note, setNote] = useState("");
  const parsed = /^\d+(\.\d{1,2})?$/.test(amt.trim())
    ? typedFils(amt.trim()) : null;
  const refusal = parsed === null ? null : claimRefusal(b, kind,
    kind === "school" ? child : null, parsed);
  const canClaim = canAct(ip.viewer) && (p.own || ip.viewer.role === "hr");
  const mine = ofKind(ip.log, "dep-claim");
  return (
    <Section id="ip-dep-al" title="Allowances"
      lede="Contractual, not statutory. A claim over what is left is refused
        with the number left.">
      <ul className={s.cards}>
        {b.school.map((x) => (
          <li key={x.depId} className={s.card}>
            <div className={s.cardHead}>
              <h3 className={s.cardTitle}>School fees, {x.name}</h3>
              <span className={s.row}><Chip>Allowed <Money value={x.cap}
                size="sm" /></Chip><Chip>Left <Money value={x.left}
                size="sm" /></Chip></span>
            </div>
          </li>))}
        <li className={s.card}>
          <div className={s.cardHead}>
            <h3 className={s.cardTitle}>Air tickets</h3>
            <span className={s.row}><Chip>{String(b.tickets.left)} of {
              String(b.tickets.allowed)} left</Chip><Chip>Up to <Money
              value={b.tickets.ticketMax} size="sm" /> each</Chip></span>
          </div>
        </li>
      </ul>
      {canClaim ? (
        <div className={s.form}>
          <div className={s.field}><label htmlFor="ip-cl-kind">Claim for
            </label>
            <select id="ip-cl-kind" className={s.select} value={kind}
              onChange={(e) => setKind(e.target.value as "school" | "ticket")}>
              <option value="school">School fees</option>
              <option value="ticket">An air ticket</option>
            </select></div>
          {kind === "school" ? (
            <div className={s.field}><label htmlFor="ip-cl-child">Child
              </label>
              <select id="ip-cl-child" className={s.select} value={child}
                onChange={(e) => setChild(e.target.value)}>
                {b.school.map((x) => <option key={x.depId} value={x.depId}>
                  {x.name}</option>)}
              </select></div>) : null}
          <div className={s.field}><label htmlFor="ip-cl-amt">Amount (AED)
            </label>
            <input id="ip-cl-amt" className={s.input} inputMode="decimal"
              value={amt} onChange={(e) => setAmt(e.target.value)} /></div>
          <div className={s.field}><label htmlFor="ip-cl-note">Note (the
            invoice or booking)</label>
            <input id="ip-cl-note" className={s.input} value={note}
              onChange={(e) => setNote(e.target.value)} /></div>
          <Btn kind="primary" label="Record the claim" disabled={
            parsed === null || refusal !== null || note.trim() === ""}
          onClick={() => {
            if (parsed === null) return;
            ip.step({ kind: "dep-claim", sponsorId: p.sponsor,
              depId: kind === "school" ? child
              : "family", allowance: kind, amount: parsed,
            note: note.trim() }, "Claim recorded");
            setAmt(""); setNote("");
          }} />
          {refusal === null ? null : <p className={s.note} role="alert">
            {refusal}</p>}
        </div>) : null}
      <h3 className={s.cardTitle}>Claims this year</h3>
      <ul className={s.list}>
        {p.claims.filter((x) => x.sponsorId === p.sponsor).map((x) => {
          const logged = mine.find((e) => `ac-new-${String(e.seq)}` === x.id);
          return (
            <li key={x.id} className={s.item}>
              <span>{x.allowance === "school" ? "School fees" : "Air ticket"
              }: <Money value={x.amount} size="sm" />. {x.note}</span>
              <span className={s.muted}>{day(x.on)}{" "}
                {logged !== undefined && canAct(ip.viewer) ? (
                  <Btn label="Undo" onClick={() => ip.undo(logged.seq)} />)
                  : null}</span></li>);
        })}
      </ul>
    </Section>
  );
}
