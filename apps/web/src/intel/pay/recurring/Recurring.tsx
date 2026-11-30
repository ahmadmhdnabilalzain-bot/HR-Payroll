import {
  FINDER_BASIS,
  findRecurring,
  FINDING_WORD,
  recurringLines,
  SOURCE_WORD,
  type Finding,
} from "../data";
import { addDays, fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import { useDemo } from "../../../demo/state";
import { nextTaskId } from "../../../demo/tasks-state";
import type { PdfDoc } from "../../../pdf/types";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { Money } from "../../../ui/Money";
import { Empty, PageHead } from "../../../ui/templates";
import { canAct, seesPerson } from "../access";
import { Basis, Btn, Chip, Guard, ipHref, NotAvailable, Section, Strip }
  from "../parts";
import { ofKind, useIp } from "../store";
import s from "../ip.module.css";

/**
 * `#/intel-pay/recurring`: recurring payable and card lines against
 * active staff, leavers and the fleet. Each finding opens its own page
 * with next steps as tasks (cancel, reassign, ask the supplier). The
 * finder cancels nothing and contacts no supplier.
 */
export function Recurring() {
  return <Guard page="recurring"><List /></Guard>;
}

function useFindings(): { all: Finding[]; open: Finding[];
  dismissed: Set<string> } {
  const { c, settings, log } = useIp();
  return useMemo(() => {
    const all = findRecurring(c, settings.priceJumpBps);
    const dismissed = new Set(ofKind(log, "finding-dismiss")
      .map((e) => e.findingId));
    return { all, open: all.filter((f) => !dismissed.has(f.id)),
      dismissed };
  }, [c, settings.priceJumpBps, log]);
}

function List() {
  const ip = useIp();
  const { all, open, dismissed } = useFindings();
  const persons = seesPerson(ip.viewer);
  const [showAll, setShowAll] = useState(false);
  const shown = (showAll ? all : open).filter((f) => persons ||
    f.personId === null);
  const total = fils(open.reduce((n, f) => n + f.monthly, 0n));
  return (
    <section className={s.page} aria-labelledby="ip-rec">
      <PageHead id="ip-rec" title="Recurring charges"
        state={open.length === 0 ? { word: "Up to date", tone: "success" }
          : { word: `${String(open.length)} open`, tone: "warning" }}
        lede="Licences, retainers, cards and fees that may no longer be
          right. Each finding has next steps you can turn into tasks."
        actions={<DownloadDoc filename="recurring-charges"
          doc={() => recDoc(open, ip.c, persons)} />} />
      <Strip items={[
        { label: "Open findings", value: String(open.length) },
        { label: "At stake each month", value: <Money value={total}
          size="lg" /> },
        { label: "Lines looked at", value: String(recurringLines(ip.c)
          .length) },
        { label: "Dismissed", value: String(dismissed.size) }]} />
      {persons ? null : <p className={s.muted}>The finance seat sees
        company charges, not the ones tied to one person.</p>}
      <ul className={s.cards}>
        {shown.map((f) => (
          <li key={f.id} className={s.card}>
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}><a href={ipHref("finding", f.id)}>
                {f.title}</a></h2>
              <span className={s.row}><Chip>{FINDING_WORD[f.kind]}</Chip>
                <Chip>{SOURCE_WORD[f.source]}</Chip>
                {dismissed.has(f.id) ? <Chip>Dismissed</Chip> : null}
              </span>
            </div>
            <p className={s.muted}>{f.why} <Money value={f.monthly}
              size="sm" /> a month.</p>
          </li>))}
      </ul>
      {shown.length === 0 ? <Empty compact title="No open finding"
        why="Nothing recurring looks wrong right now." /> : null}
      <div className={s.actions}>
        <Btn label={showAll ? "Hide dismissed" : "Show dismissed too"}
          onClick={() => setShowAll(!showAll)} />
      </div>
      <Basis>{FINDER_BASIS}</Basis>
    </section>
  );
}

/** `#/intel-pay/finding/<id>`: the item page of one finding. */
export function FindingPage(p: { id: string }) {
  return <Guard page="finding"><Item id={p.id} /></Guard>;
}

function Item(p: { id: string }) {
  const ip = useIp();
  const { dispatch, state } = useDemo();
  const { all, dismissed } = useFindings();
  const f = all.find((x) => x.id === p.id);
  const [why, setWhy] = useState("");
  if (f === undefined || (f.personId !== null &&
    !seesPerson(ip.viewer))) return <NotAvailable />;
  const made = ofKind(ip.log, "finding-task").filter((e) =>
    e.findingId === f.id);
  const dis = ofKind(ip.log, "finding-dismiss").find((e) =>
    e.findingId === f.id);
  const act = canAct(ip.viewer) && ip.viewer.role === "hr";
  const personas = ip.data.people.personas();
  const make = (step: Finding["steps"][number]): void => {
    const taskId = nextTaskId(state);
    dispatch({ type: "task-assign", draft: {
      title: `${step.label}: ${f.title}`,
      assigneeId: step.owner === "it" ? personas.itId : personas.hrId,
      assignerId: ip.viewer.me, dueDate: addDays(ip.today, 7),
      linkedTo: null, createdBy: ip.viewer.me, createdOn: ip.today,
      note: `${step.text} Nothing is cancelled automatically.` } });
    ip.step({ kind: "finding-task", findingId: f.id, step: step.id,
      taskId }, "Task made");
  };
  return (
    <section className={s.page} aria-labelledby="ip-find">
      <PageHead id="ip-find" title={f.title} lede={f.why}
        back={{ label: "Recurring charges", href: ipHref("recurring") }}
        badge={dismissed.has(f.id) ? <Chip>Dismissed</Chip> : null} />
      <Strip items={[{ label: "At stake each month", value: <Money
        value={f.monthly} size="lg" /> },
      { label: "Kind", value: FINDING_WORD[f.kind] },
      { label: "Supplier", value: f.supplier }]} />
      <Section id="ip-find-ev" title="The lines">
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">Evidence</caption>
            <thead><tr><th scope="col">Month</th><th scope="col">Billed</th>
              <th scope="col">Reference</th>
              <th scope="col" className={s.num}>Amount</th></tr></thead>
            <tbody>
              {f.evidence.map((l) => (
                <tr key={l.id}><td>{l.month}</td><td>{l.billedOn}</td>
                  <td>{l.ref}</td><td className={s.num}><Money
                    value={l.amount} size="sm" /></td></tr>))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section id="ip-find-steps" title="Next steps"
        lede="Each one becomes a task for the person who does it. The
          product cancels nothing and contacts no supplier.">
        <ul className={s.cards}>
          {f.steps.map((st) => {
            const t = made.find((e) => e.step === st.id);
            return (
              <li key={st.id} className={s.card}>
                <div className={s.cardHead}>
                  <h3 className={s.cardTitle}>{st.label}</h3>
                  {t === undefined ? null : <Chip>Task made</Chip>}
                </div>
                <p className={s.muted}>{st.text}</p>
                <div className={s.actions}>
                  {t === undefined ? <Btn kind="primary"
                    label="Make a task" disabled={!act}
                    onClick={() => make(st)} />
                    : <Btn label="Take the task back" disabled={!act}
                      onClick={() => ip.undo(t.seq)} />}
                </div>
              </li>);
          })}
        </ul>
      </Section>
      <Section id="ip-find-dis" title="Not a problem?">
        {dis === undefined ? (
          <div className={s.form}>
            <div className={s.field}><label htmlFor="ip-dis-why">Reason
            </label>
              <input id="ip-dis-why" className={s.input} value={why}
                onChange={(e) => setWhy(e.target.value)} /></div>
            <Btn label="Dismiss with a reason" disabled={!act ||
              why.trim() === ""} onClick={() => ip.step({
              kind: "finding-dismiss", findingId: f.id, reason: why.trim() },
            "Dismissed")} />
          </div>) : (
          <div className={s.row}>
            <span>Dismissed: {dis.reason}</span>
            {act ? <Btn label="Undo" onClick={() => ip.undo(dis.seq)} />
              : null}
          </div>)}
      </Section>
    </section>
  );
}

function recDoc(open: readonly Finding[], c: { employees: unknown[] },
  persons: boolean): PdfDoc {
  void c;
  return { kind: "report", landscape: true, title: "Recurring charges",
    sections: [{ table: { columns: ["Finding", "Kind", "Supplier",
      "Each month"], rows: open.filter((f) => persons || f.personId === null)
      .map((f) => [f.title, FINDING_WORD[f.kind], f.supplier,
        { fils: f.monthly }]) } },
    { heading: "Basis", paragraphs: [FINDER_BASIS] }] };
}
