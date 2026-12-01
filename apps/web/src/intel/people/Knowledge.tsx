import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import {
  credentialGuard,
  GUARD_MESSAGE,
  KNOWLEDGE_QUESTIONS,
} from "./data";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { Empty, PageHead } from "../../ui/templates";
import { canBrowseWiki, canReadWiki } from "./access";
import { css as s, dayText, ihref, NotAvailable, Notice } from "./parts";
import { useIntel } from "./useIntel";
import { VoiceNote, type Voice } from "./VoiceNote";

/**
 * `#/intel/knowledge`: the company wiki of what leavers wrote or said
 * before they left. Searchable; the manager, the successor, HR and the
 * General manager read an entry; IT does not.
 */
export function KnowledgePage() {
  const i = useIntel();
  const { t } = useLocale();
  const [q, setQ] = useState("");
  if (!i.is.settings.flags["exit.knowledge"] || i.viewer.role === "it") {
    return <NotAvailable />;
  }
  const word = q.trim().toLowerCase();
  const rows = i.is.wiki.filter((w) => w.employeeId === null
    ? canBrowseWiki(i.viewer)
    : canReadWiki(i.viewer, w, i.chain(w.employeeId))).filter((w) =>
    word === "" || `${w.title} ${w.text} ${w.role} ${w.department}`
      .toLowerCase().includes(word));
  return (
    <section className={s.page} aria-labelledby="kn-h">
      <PageHead id="kn-h" title={t("swIntelPeople.knowTitle")}
        state={{ word: t("swW2A.knowStateEntries",
          { count: rows.length }) }}
        lede={t("swIntelPeople.knowLede")}
        back={{ label: t("swIntelPeople.knowBackMoves"),
          href: "#/people/moves/leavers" }} />
      <label className={s.field}>{t("swIntelPeople.knowSearch")}
        <input className={s.input} type="search" value={q}
          onChange={(e) => setQ(e.target.value)} />
      </label>
      <p className={s.muted} role="status">
        {word === "" ? t("swIntelPeople.knowEntries", { n: rows.length })
          : t("swIntelPeople.knowEntriesMatch",
            { n: rows.length, query: q.trim() })}</p>
      <ul className={s.list}>
        {rows.map((w) => (
          <Card as="li" variant="flat" pad="sm" key={w.id}>
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}>{w.title}</h2>
              <span className={s.muted}>{dayText(w.writtenOn)}</span>
            </div>
            <p className={s.muted}>{w.employeeId === null ? w.role
              : `${i.d.people.person(w.employeeId)?.name.en ?? ""}, ` +
                w.role}</p>
            <p className={s.body} style={{ whiteSpace: "pre-wrap" }}>
              {w.text}</p>
            {w.voiceNote !== null && <p className={s.muted}>
              {t("swIntelPeople.knowVoiceNote", { file: w.voiceNote })}</p>}
            <p className={s.muted}>{t("swIntelPeople.knowKeptUntil",
              { date: dayText(w.expiresOn) })}</p>
          </Card>))}
      </ul>
      {rows.length === 0 && (word === ""
        ? <Empty compact title={t("swW2A.knowEmptyTitle")}
          why={t("swW2A.knowEmptyWhy")} />
        : <Empty compact filtered title={t("swW2A.knowNoMatchTitle")}
          onClear={() => setQ("")} />)}
    </section>
  );
}

/** The leaver's own form (a tab of the leaver's record). */
export function LeaverKnowledge(p: { id: string }) {
  const i = useIntel();
  const { t } = useLocale();
  const st = i.is.settings;
  const saved = i.is.knowledge[p.id];
  const person = i.d.people.person(p.id);
  const [agree, setAgree] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [voice, setVoice] = useState<Voice | null>(null);
  const [successor, setSuccessor] = useState("");
  const bad = KNOWLEDGE_QUESTIONS.filter((q) =>
    !credentialGuard(answers[q.id] ?? "").ok);
  const mates = i.d.people.people().filter((x) => x.id !== p.id &&
    x.status !== "left" && x.departmentId === person?.departmentId);
  if (!st.flags["exit.knowledge"]) return <NotAvailable />;
  if (saved !== undefined) {
    return (
      <div className={s.section}>
        <Notice strong title={t("swIntelPeople.knowSavedTitle")}>
          {t("swIntelPeople.knowSavedBody", { date: dayText(
            i.is.wiki.find((w) => w.employeeId === p.id)?.expiresOn ??
            i.today) })}</Notice>
        <p><a className={`${b.btn} ${b.secondary}`}
          href={ihref("knowledge")}>{t("swIntelPeople.knowOpenWiki")}</a></p>
      </div>);
  }
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      if (!agree || bad.length > 0) return;
      i.do({ type: "knowledge", rec: { employeeId: p.id, answers, voice,
        consentOn: i.today, by: i.viewer.role === "hr" ? "hr" : "leaver",
        successorId: successor === "" ? null : successor,
        writtenOn: i.today },
      title: `Handover: ${person?.role.en ?? "role"}`,
      role: person?.role.en ?? "", department: person?.departmentId ?? "",
      managerId: person?.approverId ?? null });
      i.audit("people.knowledge-captured", "Knowledge at exit",
        `Knowledge was captured from ${person?.name.en ?? "a leaver"}.`);
    }}>
      <Notice title={t("swIntelPeople.knowBeforeTitle")}>
        {t("swIntelPeople.knowBeforeBody")}</Notice>
      <label className={s.check}>
        <input type="checkbox" checked={agree}
          onChange={(e) => setAgree(e.target.checked)} />
        <span>{st.consentLine} {t("swIntelPeople.knowKeptFor",
          { months: st.retentionMonths })}</span>
      </label>
      {KNOWLEDGE_QUESTIONS.map((q) => {
        const g = credentialGuard(answers[q.id] ?? "");
        return (
          <label key={q.id} className={s.field}>{q.label}
            <span className={s.muted}>{q.hint}</span>
            <textarea className={`${s.input} ${s.area}`}
              aria-invalid={!g.ok} value={answers[q.id] ?? ""}
              onChange={(e) => setAnswers({ ...answers,
                [q.id]: e.target.value })} />
            {!g.ok && <span role="alert"><strong>{GUARD_MESSAGE}</strong>
              {" "}{t("swIntelPeople.knowLooksLike", {
              reasons: g.reasons.join(t("swIntelPeople.knowAnd")) })}</span>}
          </label>);
      })}
      <VoiceNote consent={agree} day={i.today} value={voice}
        onChange={setVoice} />
      <label className={s.field}>{t("swIntelPeople.knowSuccessor")}
        <select className={s.input} value={successor}
          onChange={(e) => setSuccessor(e.target.value)}>
          <option value="">{t("swIntelPeople.knowNotNamed")}</option>
          {mates.map((x) => <option key={x.id} value={x.id}>
            {x.name.en}, {x.role.en}</option>)}
        </select></label>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={!agree || bad.length > 0}>
          {t("swIntelPeople.knowSave")}</button>
        {!agree && <span className={s.muted}>
          {t("swIntelPeople.knowAgree")}</span>}
        {i.is.note !== null && <span role="alert">{i.is.note}</span>}
      </div>
    </form>
  );
}
