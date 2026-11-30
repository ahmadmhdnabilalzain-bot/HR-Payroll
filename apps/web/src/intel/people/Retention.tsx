import { RETENTION_RULES_VERSION, retentionIndicators, type Indicator,
  type RetentionInput } from "./data";
import b from "../../ui/button.module.css";
import { Empty, PageHead } from "../../ui/templates";
import { canRetention } from "./access";
import { css as s, dayText, Mark, NotAvailable, Notice } from "./parts";
import { retentionInputs } from "./source";
import { useIntel, type Intel } from "./useIntel";

interface Row { input: RetentionInput; name: string; role: string;
  indicators: Indicator[] }

/** Who this viewer may see: HR, everyone; a manager, direct reports. */
function rowsFor(i: Intel): Row[] {
  const direct = (id: string): boolean =>
    i.d.people.person(id)?.approverId === i.viewer.me;
  return retentionInputs(i.d).filter((x) => i.viewer.role === "hr" ||
    direct(x.employeeId)).map((input) => ({ input,
    name: i.d.people.person(input.employeeId)?.name.en ?? input.employeeId,
    role: i.d.people.person(input.employeeId)?.role.en ?? "",
    indicators: retentionIndicators(input) }))
    .filter((r) => r.indicators.length > 0);
}

/**
 * `#/intel/retention`: indicators from HR-owned records, offered as a
 * prompt for a conversation. Rules kept here and in the data package:
 *  - the basis of every indicator is shown, with the rules version;
 *  - there is no score, no ranking and no number to send anyone;
 *  - nothing leaves this page (no export, no message, no notification);
 *  - nothing is done to the person automatically; HR records that a
 *    conversation happened (a human review, audited);
 *  - absence is shown as day counts; the sick-leave part is for HR only.
 * This is profiling under the PDPL, so the module is off for real
 * tenants until an impact assessment reference is recorded.
 */
export function RetentionPage() {
  const i = useIntel();
  if (!i.is.settings.flags.retention || !canRetention(i.viewer)) {
    return <NotAvailable />;
  }
  const rows = rowsFor(i);
  const hr = i.viewer.role === "hr";
  return (
    <section className={s.page} aria-labelledby="rt-h">
      <PageHead id="rt-h" title={hr ? "Retention prompts"
        : "Team conversations"}
        state={rows.length === 0 ? { word: "Nothing to raise",
          tone: "success" } : { word: `${String(rows.length)} to look at`,
          tone: "warning" }}
        lede={"Signs from HR records that may be worth a conversation. " +
          "Each shows what it was worked out from. Nothing is decided " +
          "by this page."}
        back={{ label: "Home", href: "#/home" }} />
      <Notice strong title="How to read this">These are prompts, not
        predictions. There is no score. They are never used for pay,
        promotion or ending anyone's employment, and they are not sent
        to anyone. A person can ask HR what is held about them.</Notice>
      <p className={s.muted}>Rules {RETENTION_RULES_VERSION}. {hr
        ? "You see everyone." : "You see your direct reports only."}</p>
      {rows.length === 0 ? <Empty compact title="Nothing to raise" /> : (
        <ul className={s.list}>
          {rows.map((r) => <Person key={r.input.employeeId} i={i} r={r}
            hr={hr} />)}
        </ul>)}
    </section>
  );
}

function Person(p: { i: Intel; r: Row; hr: boolean }) {
  const { i, r } = p;
  const note = i.is.retentionNotes[r.input.employeeId];
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>{r.name}</h2>
        <span className={s.muted}>{r.role}</span>
      </div>
      <ul className={s.list} aria-label={`Why ${r.name} was raised`}>
        {r.indicators.map((x) => (
          <li key={x.id} className={s.item}>
            <span>{x.sentence}</span>
            <span className={s.muted}>Worked out from {x.inputs.join(", ")}.
              {" "}Rule: {x.rule}.</span>
          </li>))}
      </ul>
      {p.hr && r.input.sickDays > 0 && <p className={s.muted}>HR only: of
        the unplanned leave, {r.input.sickDays} days were sick leave.</p>}
      {note === undefined ? (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              i.do({ type: "retention-note", employeeId: r.input.employeeId,
                note: { on: i.today, role: i.viewer.role,
                  outcome: "talked" } });
              i.audit("people.retention-talked", "Retention prompt",
                "A retention prompt was followed by a conversation.");
            }}>We talked</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              i.do({ type: "retention-note", employeeId: r.input.employeeId,
                note: { on: i.today, role: i.viewer.role,
                  outcome: "no-action" } });
              i.audit("people.retention-no-action", "Retention prompt",
                "A retention prompt was reviewed and no action was taken.");
            }}>No action needed</button>
        </div>
      ) : (
        <Mark state="done">{note.outcome === "talked" ? "A conversation " +
          "was held" : "Reviewed, no action"} on {dayText(note.on)}</Mark>)}
    </li>
  );
}
