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
import { Card } from "../../ui/kit";

/**
 * `#/intel/binder[/<person>]`: the labour-dispute evidence binder
 * (spec 4). It opens only for an employee CASE with a reason recorded:
 * a typed link with no case shows the open-case form and nothing of the
 * person. HR manager and General manager only. Every open, compile and
 * download is in the access log, which cannot be taken back.
 */
export function BinderPage(p: { person?: string | undefined }) {
  const { t } = useLocale();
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
    <GovPage id="binder-h" title={t("swIntelGov.binderTitle")}
      state={mine === null ? { word: t("swW2B.binderClosed") }
        : { word: t("swW2B.binderCaseOpen") }}
      lede={t("swIntelGov.binderLede")}
      back={{ label: t("swIntelGov.govName"), href: govHref() }}>
      {p.person === undefined || mine === null
        ? <OpenCase person={p.person} /> : <Dossier person={p.person}
          caseSeq={mine.seq} />}
      <SceneNote />
    </GovPage>
  );
}

function OpenCase(p: { person: string | undefined }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const run = useGovDo();
  const id = useId();
  const v = viewerOf(data, state);
  const [who, setWho] = useState(p.person ?? "");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const open = (): void => {
    const why = who === "" ? t("swIntelGov.binderPickPerson")
      : reasonProblem(reason, note);
    setErr(why);
    if (why !== null || !canAct(v, "binder")) return;
    run({ kind: "binder-open", employeeId: who, reasonId: reason,
      note: note.trim() }, t("swIntelGov.binderOpenToast"),
    false);
    location.hash = govHref("binder", who);
  };
  return (
    <Block id="binder-open" title={t("swIntelGov.binderOpenCase")}>
      <p className={s.muted}>{t("swIntelGov.binderClosed")}</p>
      <form className={s.form} aria-label={t("swIntelGov.binderOpenCase")}
        onSubmit={(e) => { e.preventDefault(); open(); }}>
        <label className={s.field} htmlFor={`${id}-p`}>
          <span>{t("swIntelGov.binderWho")}</span>
          <select id={`${id}-p`} className={s.input} value={who}
            onChange={(e) => setWho(e.target.value)}>
            <option value="">{t("swIntelGov.choosePerson")}</option>
            {data.employees().map((e) => <option key={e.id} value={e.id}>
              {e.name.en}</option>)}
          </select>
        </label>
        <label className={s.field} htmlFor={`${id}-r`}>
          <span>{t("swIntelGov.reason")}</span>
          <select id={`${id}-r`} className={s.input} value={reason}
            onChange={(e) => setReason(e.target.value)}>
            <option value="">{t("swIntelGov.binderChooseReason")}</option>
            {BINDER_REASONS.map((r) => <option key={r.id} value={r.id}>
              {r.label}</option>)}
          </select>
        </label>
        <label className={s.field} htmlFor={`${id}-n`}>
          <span>{t("swIntelGov.binderLine")}</span>
          <textarea id={`${id}-n`} className={`${s.input} ${s.area}`}
            value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        {err !== null && <p className={s.error} role="alert">{err}</p>}
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {t("swIntelGov.binderOpenBtn")}</button>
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
  const { lang, t } = useLocale();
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
  const stepWord = (k: string): string => k === "binder-open"
    ? t("swIntelGov.binderCaseOpened") : k === "binder-compile"
      ? t("swIntelGov.binderCompiled") : t("swIntelGov.binderDownloaded");
  const pdf = (): PdfDoc => ({ kind: "report",
    title: t("swIntelGov.binderTitle"),
    subtitle: t("swIntelGov.binderPdfSub", { who: doc.employeeName,
      on: doc.compiledOn }),
    reference: doc.code,
    meta: [[t("swIntelGov.binderVerifCode"), doc.code],
      [t("swIntelGov.binderHashLabel"), doc.hash],
      [t("swIntelGov.binderCompiledOn"), doc.compiledOn]],
    sections: [
      { heading: t("swIntelGov.binderContents"), table: {
        columns: [t("swIntelGov.binderColNo"), t("swIntelGov.binderColSec")],
        rows: [...doc.sections.map((x, i) => [String(i + 1), x.title]),
          [String(doc.sections.length + 1), t("swIntelGov.binderAccessLog")],
          [String(doc.sections.length + 2),
            t("swIntelGov.binderVerification")]] } },
      ...doc.sections.map((x, i) => ({ heading: `${i + 1}. ${x.title}`,
        paragraphs: x.paragraphs, ...(x.table === undefined ? {}
          : { table: x.table }) })),
      { heading: `${doc.sections.length + 1}. ${
        t("swIntelGov.binderAccessLog")}`,
        table: { columns: [t("swIntelGov.binderColWhen"),
          t("swIntelGov.binderColWho"), t("swIntelGov.binderColStep")],
        rows: log.map((e) => [e.on, nameOf(e.by), stepWord(e.kind)]) } },
      { heading: `${doc.sections.length + 2}. ${
        t("swIntelGov.binderVerification")}`,
        paragraphs: [t("swIntelGov.binderPdfHash", { code: doc.code }),
          BINDER_DISCLAIMER] }] });
  return (
    <>
      <Block id="dossier-case" title={t("swIntelGov.binderCaseOf", { name })}>
        <p className={s.muted}>{t("swIntelGov.binderOpenedFor", {
          what: BINDER_REASONS.find((r) => r.id === (reason?.kind ===
            "binder-open" ? reason.reasonId : ""))?.label ?? "" })}</p>
        {!compiled ? (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!canAct(v, "binder")}
              onClick={() => run({ kind: "binder-compile",
                employeeId: p.person, code: doc.code },
              t("swIntelGov.binderCompileToast"), false)}>
              {t("swIntelGov.binderCompile")}</button>
          </div>
        ) : (
          <div className={s.row}>
            <DownloadPdf doc={pdf} filename={`case-binder-${doc.code}.pdf`}
              label={t("swIntelGov.binderDownload")} onRun={() => run({
                kind: "binder-download", employeeId: p.person,
                code: doc.code }, t("swIntelGov.binderDlToast"), false)} />
          </div>
        )}
        <Card variant="tinted" informational pad="none">
          <p className={s.note}>{BINDER_DISCLAIMER}</p>
        </Card>
      </Block>
      {compiled && (
        <>
          <Block id="dossier-id" title={t("swIntelGov.binderVerification")}>
            <p>{t("swIntelGov.binderCodeWord")} <strong>{doc.code}</strong>.
              {" "}{t("swIntelGov.binderHashLabel")}{" "}
              <span className={s.mono}>{doc.hash.slice(0, 16)}</span>
              {" ... "}{t("swIntelGov.binderHashNote")}</p>
            <ol className={s.steps}>
              {doc.sections.map((x) => <li key={x.id}>{x.title}</li>)}
            </ol>
          </Block>
          {doc.sections.map((x) => (
            <Block key={x.id} id={`sec-${x.id}`} title={x.title}>
              {x.paragraphs.map((para) => <p key={para} className={s.muted}>
                {mask(para)}</p>)}
              {x.table !== undefined && (
                <Card as="div" pad="none" container className={s.scroll}>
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
                </Card>)}
            </Block>
          ))}
        </>
      )}
      <Block id="dossier-log" title={t("swIntelGov.binderAccessLog")}>
        <ul className={s.list}>
          {log.map((e) => (
            <Card as="li" variant="flat" pad="md" key={e.seq} informational>
              <span>{t("swIntelGov.binderLogLine", { what: stepWord(e.kind),
                who: nameOf(e.by), date: formatDate(e.on, lang) })}</span>
              {e.kind === "binder-open" && <span className={s.muted}>
                {e.note}</span>}
            </Card>))}
        </ul>
      </Block>
    </>
  );
}
