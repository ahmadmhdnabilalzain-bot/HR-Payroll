import { useId, useState } from "react";
import {
  BINDER_DISCLAIMER,
  BINDER_REASONS,
  mayOpenBinder,
  policyLibrary,
  reasonProblem,
} from "../../demo/data/governance";
import type { BinderDoc } from "../../demo/data/governance-types";
import { ackKey } from "../../demo/policies-state";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { DownloadPdf } from "../../pdf";
import type { PdfDoc } from "../../pdf";
import { useReportsSource } from "../../reports/load";
import b from "../../ui/button.module.css";
import { useMaskText } from "../../ui/mask";
import { canAct, gate, viewerOf } from "./access";
import { useGovDo } from "./actions";
import { Block, GovPage, NotOpen, SceneNote, govHref } from "./bits";
import { binderLog, openCase } from "./model";
import { tenantUsesWps, tenantWpsUnconfirmed } from "./modules";
import s from "./gov.module.css";

/**
 * `#/intel/binder[/<person>]`: the labour-dispute evidence binder
 * (spec 4). It opens only for an employee CASE with a reason recorded:
 * a typed link with no case shows the open-case form and nothing of the
 * person. HR manager and General manager only. Every open, compile and
 * download is in the access log, which cannot be taken back.
 */
export function BinderPage(p: { person?: string | undefined }) {
  const { data, state } = useDemo();
  const v = viewerOf(data, state);
  const g = gate(v, "binder");
  if (g !== "ok" || !mayOpenBinder(v.role)) {
    return <NotOpen off={g === "off"} />;
  }
  if (p.person !== undefined && !data.employees().some((e) =>
    e.id === p.person)) {
    return <NotOpen off={false} />;
  }
  const mine = p.person === undefined ? null
    : openCase(state, p.person, v.me);
  return (
    <GovPage id="binder-h" title="Case binder"
      state={mine === null ? { word: "Closed" } : { word: "Case open" }}
      lede="One person's records for a case, in one file with a contents
        page, a code and an access log. It opens for a case with a reason,
        never for browsing."
      back={{ label: "Governance", href: govHref() }}>
      {p.person === undefined || mine === null
        ? <OpenCase person={p.person} /> : <Dossier person={p.person}
          caseSeq={mine.seq} />}
      <SceneNote />
    </GovPage>
  );
}

function OpenCase(p: { person: string | undefined }) {
  const { data, state } = useDemo();
  const run = useGovDo();
  const id = useId();
  const v = viewerOf(data, state);
  const [who, setWho] = useState(p.person ?? "");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const open = (): void => {
    const why = who === "" ? "Pick the person the case is about."
      : reasonProblem(reason, note);
    setErr(why);
    if (why !== null || !canAct(v, "binder")) return;
    run({ kind: "binder-open", employeeId: who, reasonId: reason,
      note: note.trim() }, "Case opened. The reason is in the access log.",
    false);
    location.hash = govHref("binder", who);
  };
  return (
    <Block id="binder-open" title="Open a case">
      <p className={s.muted}>The person's records stay closed until a
        reason is recorded. The reason and who opened the case are written
        to the access log.</p>
      <form className={s.form} aria-label="Open a case"
        onSubmit={(e) => { e.preventDefault(); open(); }}>
        <label className={s.field} htmlFor={`${id}-p`}>
          <span>Who is the case about</span>
          <select id={`${id}-p`} className={s.input} value={who}
            onChange={(e) => setWho(e.target.value)}>
            <option value="">Choose a person</option>
            {data.employees().map((e) => <option key={e.id} value={e.id}>
              {e.name.en}</option>)}
          </select>
        </label>
        <label className={s.field} htmlFor={`${id}-r`}>
          <span>Reason</span>
          <select id={`${id}-r`} className={s.input} value={reason}
            onChange={(e) => setReason(e.target.value)}>
            <option value="">Choose a reason</option>
            {BINDER_REASONS.map((r) => <option key={r.id} value={r.id}>
              {r.label}</option>)}
          </select>
        </label>
        <label className={s.field} htmlFor={`${id}-n`}>
          <span>A line on the case</span>
          <textarea id={`${id}-n`} className={`${s.input} ${s.area}`}
            value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        {err !== null && <p className={s.error} role="alert">{err}</p>}
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            Open the case</button>
        </div>
      </form>
    </Block>
  );
}

function useDoc(person: string): BinderDoc {
  const { data, state } = useDemo();
  const src = useReportsSource();
  const acks = policyLibrary().map((x) => ({ title: x.title,
    version: x.version,
    on: state.policyAcks[ackKey(person, x.id)]?.on ?? null }));
  const trail = src.auditWith(state.auditAdded).rows.filter((r) =>
    r.ref !== undefined && (r.ref.personId === person ||
      (r.ref.kind === "employee" && r.ref.id === person)))
    .map((r) => ({ when: r.when, who: r.who, summary: r.summary }));
  return data.governance.binder({ employeeId: person,
    usesWps: tenantUsesWps(),
    wpsUnconfirmed: tenantWpsUnconfirmed(), acks, trail }, data.people.asOf);
}

function Dossier(p: { person: string; caseSeq: number }) {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const run = useGovDo();
  const mask = useMaskText();
  const v = viewerOf(data, state);
  const doc = useDoc(p.person);
  const log = binderLog(state, p.person);
  const compiled = log.some((e) => e.kind === "binder-compile" &&
    e.seq > p.caseSeq);
  const name = data.employee(p.person).name.en;
  const nameOf = (id: string): string => data.employee(id).name.en;
  const reason = log.find((e) => e.seq === p.caseSeq);
  const pdf = (): PdfDoc => ({ kind: "report", title: "Case binder",
    subtitle: `${doc.employeeName}. Compiled ${doc.compiledOn}.`,
    reference: doc.code,
    meta: [["Verification code", doc.code], ["Content hash",
      doc.hash], ["Compiled on", doc.compiledOn]],
    sections: [
      { heading: "Contents", table: { columns: ["No.", "Section"],
        rows: [...doc.sections.map((x, i) => [String(i + 1), x.title]),
          [String(doc.sections.length + 1), "Access log"],
          [String(doc.sections.length + 2), "Verification"]] } },
      ...doc.sections.map((x, i) => ({ heading: `${i + 1}. ${x.title}`,
        paragraphs: x.paragraphs, ...(x.table === undefined ? {}
          : { table: x.table }) })),
      { heading: `${doc.sections.length + 1}. Access log`,
        table: { columns: ["When", "Who", "Step"], rows: log.map((e) =>
          [e.on, nameOf(e.by), e.kind === "binder-open" ? "Case opened"
            : e.kind === "binder-compile" ? "Compiled" : "Downloaded"]) } },
      { heading: `${doc.sections.length + 2}. Verification`,
        paragraphs: [`Code ${doc.code}. The hash covers the canonical ` +
          "content before any amounts are hidden, so a copy with hidden " +
          "amounts carries the same code.", BINDER_DISCLAIMER] }] });
  return (
    <>
      <Block id="dossier-case" title={`Case: ${name}`}>
        <p className={s.muted}>Opened for: {BINDER_REASONS.find((r) =>
          r.id === (reason?.kind === "binder-open" ? reason.reasonId : ""))
          ?.label}.</p>
        {!compiled ? (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!canAct(v, "binder")}
              onClick={() => run({ kind: "binder-compile",
                employeeId: p.person, code: doc.code },
              "Binder compiled.", false)}>Compile the binder</button>
          </div>
        ) : (
          <div className={s.row}>
            <DownloadPdf doc={pdf} filename={`case-binder-${doc.code}.pdf`}
              label="Download the PDF" onRun={() => run({
                kind: "binder-download", employeeId: p.person,
                code: doc.code }, "Download logged.", false)} />
          </div>
        )}
        <p className={s.note}>{BINDER_DISCLAIMER}</p>
      </Block>
      {compiled && (
        <>
          <Block id="dossier-id" title="Verification">
            <p>Code <strong>{doc.code}</strong>. Content hash{" "}
              <span className={s.mono}>{doc.hash.slice(0, 16)}</span>
              {" ..."} The hash covers the content before amounts are
              hidden; a copy with hidden amounts carries the same code.</p>
            <ol className={s.steps}>
              {doc.sections.map((x) => <li key={x.id}>{x.title}</li>)}
            </ol>
          </Block>
          {doc.sections.map((x) => (
            <Block key={x.id} id={`sec-${x.id}`} title={x.title}>
              {x.paragraphs.map((t) => <p key={t} className={s.muted}>
                {mask(t)}</p>)}
              {x.table !== undefined && (
                <div className={s.scroll}>
                  <table className={s.table}>
                    <caption className="visually-hidden">{x.title}
                    </caption>
                    <thead><tr>{x.table.columns.map((c) => (
                      <th key={c} scope="col">{c}</th>))}</tr></thead>
                    <tbody>
                      {x.table.rows.map((r, i) => (
                        <tr key={i}>{r.map((c, j) => (
                          <td key={j}>{mask(c)}</td>))}</tr>))}
                    </tbody>
                  </table>
                </div>)}
            </Block>
          ))}
        </>
      )}
      <Block id="dossier-log" title="Access log">
        <ul className={s.list}>
          {log.map((e) => (
            <li key={e.seq} className={s.card}>
              <span>{e.kind === "binder-open" ? "Case opened"
                : e.kind === "binder-compile" ? "Compiled" : "Downloaded"}
                {" by "}{nameOf(e.by)}{" on "}{formatDate(e.on, lang)}</span>
              {e.kind === "binder-open" && <span className={s.muted}>
                {e.note}</span>}
            </li>))}
        </ul>
      </Block>
    </>
  );
}
