import { useState, type FormEvent } from "react";
import {
  REGULATED_INTERVIEW,
  type EndKind,
  type RegulatedClass,
  type RegStep,
} from "./data";
import { regulator } from "../../tenant/say";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Empty, PageHead } from "../../ui/templates";
import { canExit, canRecordExit } from "./access";
import { exitInterviewDoc } from "./docs";
import { exitViewOf, type ExitView } from "./exitView";
import { css as s, dayText, ihref, Mark, NotAvailable, Notice, Strip }
  from "./parts";
import { useIntel, type Intel } from "./useIntel";

const CLASS_WORD: Record<RegulatedClass, string> = {
  "authorised-individual": "Authorised individual",
  "material-risk-taker": "Material risk taker", none: "Not regulated" };

const STATE_WORD: Record<RegStep["state"], string> = { done: "Done",
  open: "Open", overdue: "Overdue", "not-needed": "Not needed" };

const dotOf = (x: RegStep["state"]): "done" | "open" | "warn" | "off" =>
  x === "done" ? "done" : x === "overdue" ? "warn" : x === "open" ? "open"
    : "off";

/** `#/intel/exit` (list) and `#/intel/exit/<person>` (one ending). */
export function ExitPage(p: { id?: string | undefined }) {
  const i = useIntel();
  if (!i.is.settings.flags["exit.regulated"] || !canExit(i.viewer)) {
    return <NotAvailable />;
  }
  return p.id === undefined ? <ExitList i={i} /> :
    <ExitRecordPage i={i} id={p.id} />;
}

function ExitList(p: { i: Intel }) {
  const { i } = p;
  const flagged = i.d.people.people().filter((x) =>
    (i.is.regulated[x.id] ?? "none") !== "none");
  const rows = i.is.endings.map((e) => exitViewOf(i, e.employeeId))
    .filter((v): v is ExitView => v !== null);
  const open = rows.reduce((n, v) => n + v.steps.filter((x) =>
    x.state === "open" || x.state === "overdue").length, 0);
  return (
    <section className={s.page} aria-labelledby="ex-h">
      <PageHead id="ex-h" title="Regulated exits"
        state={open > 0 ? { word: `${String(open)} steps open`,
          tone: "warning" } : { word: "Up to date", tone: "success" }}
        lede={`Steps ${regulator()} text asks for when a regulated person ` +
          "leaves, with what is still open beside the settlement date. " +
          "As we read the text; HR decides who is regulated."}
        back={{ label: "Joining and leaving",
          href: "#/people/moves/leavers" }} />
      <Strip items={[["Endings in hand", rows.length],
        ["Regulated people", flagged.length],
        ["Steps open or overdue", open]]} />
      <div className={s.section}>
        <h2 className={s.h2}>Endings in hand</h2>
        {rows.length === 0 ? <Empty compact title="No endings in hand"
          why="Plan an ending below to see its steps." /> : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="visually-hidden">Endings in hand
              </caption>
              <thead><tr><th scope="col">Person</th>
                <th scope="col">Regulated as</th>
                <th scope="col">Ending</th><th scope="col">Last day</th>
                <th scope="col">Steps</th><th scope="col">Clearance</th>
              </tr></thead>
              <tbody>
                {rows.map((v) => (
                  <tr key={v.record.employeeId}>
                    <td><a className={s.link}
                      href={ihref("exit", v.record.employeeId)}>
                      {v.name}</a></td>
                    <td>{CLASS_WORD[v.record.regulated]}</td>
                    <td>{v.record.endKind === "resignation" ? "Resignation"
                      : "Termination (plan)"}</td>
                    <td>{v.record.lastDay === null ? "Not set"
                      : dayText(v.record.lastDay)}</td>
                    <td>{stepsText(v.steps)}</td>
                    <td>{v.clearance.text}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>)}
      </div>
      <PlanEnding i={i} />
      <Flags i={i} />
    </section>
  );
}

const stepsText = (steps: RegStep[]): string => {
  const need = steps.filter((x) => x.state !== "not-needed");
  return need.length === 0 ? "None needed" : `${need.filter((x) =>
    x.state === "done").length} of ${need.length} done`;
};

/** A what-if: the steps of an ending that has not happened. It adds
 * no leaver and no settlement; it lives in this slice only. */
function PlanEnding(p: { i: Intel }) {
  const { i } = p;
  const [id, setId] = useState("");
  const [kind, setKind] = useState<EndKind>("termination");
  const [day, setDay] = useState("");
  const free = i.d.people.people().filter((x) => x.status !== "left" &&
    !i.is.endings.some((e) => e.employeeId === x.id));
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (id === "" || day === "") return;
    i.do({ type: "draft-ending", employeeId: id, endKind: kind,
      regulated: i.is.regulated[id] ?? "none", lastDay: day });
    location.hash = ihref("exit", id);
  };
  return (
    <form className={s.card} onSubmit={submit}
      aria-labelledby="ex-plan">
      <h2 className={s.cardTitle} id="ex-plan">Plan an ending</h2>
      <p className={s.muted}>A what-if. It shows the steps, adds no
        leaver and changes no pay.</p>
      <div className={s.form}>
        <label className={s.field}>Person
          <select className={s.input} value={id}
            onChange={(e) => setId(e.target.value)}>
            <option value="">Choose a person</option>
            {free.map((x) => <option key={x.id} value={x.id}>
              {x.name.en}, {CLASS_WORD[i.is.regulated[x.id] ?? "none"]}
            </option>)}
          </select></label>
        <label className={s.field}>The company ends the employment, or the
          person resigns
          <select className={s.input} value={kind}
            onChange={(e) => setKind(e.target.value as EndKind)}>
            <option value="termination">The company ends it</option>
            <option value="resignation">The person resigns</option>
          </select></label>
        <label className={s.field}>Planned last working day
          <input className={s.input} type="date" value={day}
            onChange={(e) => setDay(e.target.value)} /></label>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={id === "" || day === "" || !canRecordExit(i.viewer)}>
            Show the steps</button>
        </div>
      </div>
    </form>
  );
}

/** HR enters who is regulated; the product never infers it. */
function Flags(p: { i: Intel }) {
  const { i } = p;
  const rows = i.d.people.people().filter((x) => x.status !== "left");
  const edit = canRecordExit(i.viewer);
  return (
    <div className={s.section}>
      <h2 className={s.h2}>Who is regulated</h2>
      <p className={s.muted}>Entered by HR from {regulator()}'s list of
        authorised positions. Which positions beyond the Board and Senior
        Management count was not found in the text read, so it is never
        worked out here.</p>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">Regulated people</caption>
          <thead><tr><th scope="col">Person</th><th scope="col">Role</th>
            <th scope="col">Regulated as</th></tr></thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.id}>
                <td>{x.name.en}</td><td>{x.role.en}</td>
                <td>
                  <select className={s.input} disabled={!edit}
                    aria-label={`Regulated as, ${x.name.en}`}
                    value={i.is.regulated[x.id] ?? "none"}
                    onChange={(e) => {
                      i.do({ type: "set-regulated", employeeId: x.id,
                        value: e.target.value as RegulatedClass });
                      i.audit("people.regulated-flag-set",
                        "Regulated role flag", `HR set a regulated role ` +
                        `flag for ${x.name.en}.`);
                    }}>
                    {(Object.keys(CLASS_WORD) as RegulatedClass[]).map(
                      (c) => <option key={c} value={c}>{CLASS_WORD[c]}
                      </option>)}
                  </select>
                </td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ExitRecordPage(p: { i: Intel; id: string }) {
  const v = exitViewOf(p.i, p.id);
  if (v === null) {
    return <NotAvailable why="No ending is recorded for this person." />;
  }
  return (
    <section className={s.page} aria-labelledby="exr-h">
      <PageHead id="exr-h" title={v.name}
        lede={`${v.title}. ${CLASS_WORD[v.record.regulated]}.`}
        back={{ label: "Regulated exits", href: ihref("exit") }} />
      <ExitPanel id={p.id} />
    </section>
  );
}

/** The steps, the settlement beside its clearance, the access tasks.
 * Used on the exit page and as a tab of the leaver's record. */
export function ExitPanel(p: { id: string }) {
  const i = useIntel();
  const v = exitViewOf(i, p.id);
  if (v === null) return <p className={s.muted}>No ending is recorded for
    this person.</p>;
  const canWrite = canRecordExit(i.viewer);
  const plan = v.leaverId === null;
  return (
    <div className={s.section}>
      <Beside v={v} />
      {v.steps.length > 0 && (
        <div className={s.section}>
          <h2 className={s.h2}>Steps {regulator()} text asks for</h2>
          {v.steps.map((st) => (
            <StepCard key={st.id} i={i} v={v} step={st} write={canWrite} />))}
        </div>)}
      {plan && v.record.regulated !== "none" && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!canWrite || i.is.confirmed[p.id] === true}
            onClick={() => {
              i.do({ type: "confirm-last-day", employeeId: p.id });
              i.audit("people.exit-last-day-confirmed", "Planned ending",
                `HR confirmed the planned last working day for ${v.name}.`);
            }}>
            {i.is.confirmed[p.id] === true ? "Last day confirmed"
              : "Confirm the last working day"}</button>
          {i.is.note !== null && <span role="alert">{i.is.note}</span>}
        </div>)}
      <Access i={i} id={p.id} write={canWrite} />
    </div>
  );
}

function Beside(p: { v: ExitView }) {
  const { v } = p;
  return (
    <div className={s.section}>
      <h2 className={s.h2}>Settlement and clearance</h2>
      {v.beside === null || v.settlementFils === null ? (
        <p className={s.muted}>No settlement yet: this is a plan.
          Clearance so far: {v.clearance.text}</p>) : (
        <div className={s.card}>
          <div className={s.row}>
            <span>Settlement so far</span>
            <Money value={v.settlementFils as never} size="md" />
            <span className={s.muted}>due {dayText(v.beside.dueOn)}
              {" "}({v.beside.dueInDays < 0
                ? `${-v.beside.dueInDays} days ago`
                : `in ${v.beside.dueInDays} days`})</span>
          </div>
          <Mark state={v.clearance.outstanding ? "warn" : "done"}>
            Clearance: {v.clearance.text}</Mark>
          {v.clearance.open.length > 0 && (
            <ul className={s.list} aria-label="Open clearance items">
              {v.clearance.open.map((x) => <li key={x}>{x}</li>)}
            </ul>)}
          {v.beside.warning !== null && (
            <Notice strong title="Check" label="Clearance warning">
              {v.beside.warning}</Notice>)}
          <p className={s.muted}>The settlement is paid within 14 days of
            the last working day. Nothing here holds it.</p>
        </div>)}
    </div>
  );
}

function StepCard(p: { i: Intel; v: ExitView; step: RegStep;
  write: boolean }) {
  const { i, v, step } = p;
  const id = v.record.employeeId;
  return (
    <div className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>{step.title}</h3>
        <Mark state={dotOf(step.state)}>{STATE_WORD[step.state]}</Mark>
      </div>
      <p className={s.body}>{step.detail}</p>
      <p className={s.muted}>{step.basis}</p>
      {step.due !== null && <p className={s.muted}>Due {dayText(step.due)}
      </p>}
      {p.write && step.state !== "not-needed" && step.state !== "done" && (
        step.id === "non-objection" ? <RefForm label="Non-objection"
          onSave={(ref, on) => {
            i.do({ type: "non-objection", employeeId: id, reference: ref,
              on });
            i.audit("people.non-objection-recorded", "Regulated exit",
              `HR recorded a non-objection from ${regulator()} for ${v.name}.`);
          }} /> : step.id === "notify" ? <Notify i={i} id={id} v={v} />
          : <Interview i={i} id={id} v={v} />)}
      {step.id === "notify" && v.record.notified !== null &&
        <p className={s.muted}>Proof on file: {v.record.notified.proofFile}
        </p>}
      {step.id === "interview" && v.record.interview !== null && (
        <DownloadDoc doc={() => exitInterviewDoc(v)}
          filename={`exit-interview-${id}`} />)}
    </div>
  );
}

function RefForm(p: { label: string; onSave(ref: string, on: string): void }) {
  const [ref, setRef] = useState("");
  const [on, setOn] = useState("");
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      p.onSave(ref, on);
    }}>
      <label className={s.field}>{p.label} reference
        <input className={s.input} value={ref}
          onChange={(e) => setRef(e.target.value)} /></label>
      <label className={s.field}>Date of the letter
        <input className={s.input} type="date" value={on}
          onChange={(e) => setOn(e.target.value)} /></label>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          Record it</button></div>
    </form>
  );
}

function Notify(p: { i: Intel; id: string; v: ExitView }) {
  const { i, id, v } = p;
  const [ref, setRef] = useState("");
  const [on, setOn] = useState(i.today);
  const [file, setFile] = useState("");
  const [rec, setRec] = useState(v.record.noticeReceivedOn ?? "");
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      if (v.record.noticeReceivedOn === null && rec !== "") {
        i.do({ type: "notice-received", employeeId: id, on: rec });
      }
      if (ref !== "" && file !== "") {
        i.do({ type: "notified", employeeId: id, reference: ref, on,
          proofFile: file });
        i.audit("people.regulator-notified", "Regulated exit",
          `HR recorded the notice to ${regulator()} for ${v.name}.`);
      }
    }}>
      {v.record.noticeReceivedOn === null && (
        <label className={s.field}>Day the resignation notice arrived
          <input className={s.input} type="date" value={rec}
            onChange={(e) => setRec(e.target.value)} /></label>)}
      <label className={s.field}>Reference of the notice sent
        <input className={s.input} value={ref}
          onChange={(e) => setRef(e.target.value)} /></label>
      <label className={s.field}>Day it was sent
        <input className={s.input} type="date" value={on}
          onChange={(e) => setOn(e.target.value)} /></label>
      <label className={s.field}>Proof (file name)
        <input className={s.input} value={file}
          onChange={(e) => setFile(e.target.value)} /></label>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          Record it</button></div>
    </form>
  );
}

function Interview(p: { i: Intel; id: string; v: ExitView }) {
  const { i, id, v } = p;
  const [held, setHeld] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const by = i.d.people.person(i.viewer.me)?.name.en ?? "HR";
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      i.do({ type: "interview", employeeId: id, record: { heldOn: held,
        heldBy: by, answers, fileName: `exit-interview-${id}.pdf` } });
      i.audit("people.exit-interview-recorded", "Regulated exit",
        `HR recorded the documented exit interview for ${v.name}.`);
    }}>
      <p className={s.muted}>The template. Every question is needed.</p>
      <label className={s.field}>Day it was held
        <input className={s.input} type="date" value={held}
          onChange={(e) => setHeld(e.target.value)} /></label>
      {REGULATED_INTERVIEW.map((q) => (
        <label key={q.id} className={s.field}>{q.label}
          <textarea className={`${s.input} ${s.area}`}
            value={answers[q.id] ?? ""}
            onChange={(e) => setAnswers({ ...answers,
              [q.id]: e.target.value })} /></label>))}
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          Save the record</button>
        {i.is.note !== null && <span role="alert">{i.is.note}</span>}
      </div>
    </form>
  );
}

function Access(p: { i: Intel; id: string; write: boolean }) {
  const { i, id } = p;
  const done = new Set(i.is.accessDone[id] ?? []);
  return (
    <div className={s.section}>
      <h2 className={s.h2}>Access to close</h2>
      <p className={s.muted}>IT closes these on the last day. The list
        names systems only.</p>
      <ul className={s.list}>
        {i.is.settings.accessSystems.map((x) => (
          <li key={x} className={s.item}>
            <div className={s.row}>
              <Mark state={done.has(x) ? "done" : "open"}>{x}:
                {done.has(x) ? " closed" : " open"}</Mark>
              {!done.has(x) && p.write && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => {
                    i.do({ type: "close-access", employeeId: id,
                      system: x });
                    i.audit("people.exit-access-closed", "Exit access",
                      `Access to ${x} was marked closed for a leaver.`);
                  }}>Mark closed</button>)}
            </div>
          </li>))}
      </ul>
    </div>
  );
}

/** The leaver's clearance in the record's side panel. */
export function ClearanceStat(p: { id: string }) {
  const i = useIntel();
  const v = exitViewOf(i, p.id);
  return <>{v === null ? "Not tracked" : v.clearance.text}</>;
}
