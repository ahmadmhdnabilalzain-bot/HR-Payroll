import { useId, useMemo, useState } from "react";
import {
  CHECK_NOW_NOTE,
  LAW_SOURCES,
  noteProblem,
  policyLibrary,
  redline,
  REDLINE_NOTE,
  suggestSections,
} from "../../demo/data/governance";
import type { LawSource } from "../../demo/data/governance-types";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import { Empty, StatusPill } from "../../ui/templates";
import { canAct, gate, viewerOf } from "./access";
import { useGovDo } from "./actions";
import { Block, GovPage, NotOpen, SceneNote, Strip, govHref } from "./bits";
import { lastChecked, lawDrafts, type LawDraft } from "./model";
import s from "./gov.module.css";
import { SampleEmpty } from "../../ux/flow/SampleEmpty";

/**
 * `#/intel/law`: the handbook law-change watch (spec 7). Official
 * sources as data, a manual "check now" that fetches nothing, a change
 * note with the source's own words, and a suggested redline against the
 * stored policy for the other of HR and the General manager to sign off
 * or decline. Nothing is published and no stored policy changes.
 */
export function LawPage() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const v = viewerOf(data, state);
  const g = gate(v, "lawwatch");
  if (g !== "ok") return <NotOpen off={g === "off"} />;
  const drafts = lawDrafts(state);
  const waiting = drafts.filter((d) => d.signoff === null).length;
  return (
    <GovPage id="law-h" title={t("swIntelGov.lawTitle")}
      state={waiting > 0 ? { word: t("swW2B.lawWaitingN",
        { n: String(waiting) }), tone: "warning" }
        : { word: t("swW2B.lawUpToDate"), tone: "success" }}
      lede={t("swIntelGov.lawLede")}
      back={{ label: t("swIntelGov.govName"), href: govHref() }}>
      <Strip items={[[t("swIntelGov.lawSources"), LAW_SOURCES.length],
        [t("swIntelGov.lawDrafts"), drafts.length],
        [t("swIntelGov.lawWaiting"), waiting]]} />
      <p className={s.note}>{REDLINE_NOTE} {t("swIntelGov.lawNoWeb")}</p>
      <Sources may={canAct(v, "lawwatch")} />
      {canAct(v, "lawwatch") && <NewNote />}
      <Block id="law-drafts" title={t("swIntelGov.lawSuggested")}>
        {drafts.length === 0 ? <SampleEmpty kind="drafts" compact
          title={t("swW2B.lawNoDraftsTitle")}
          why={t("swW2B.lawNoDraftsWhy")} /> : (
          <ul className={s.list}>
            {drafts.map((d) => <Draft key={d.seq} d={d} />)}
          </ul>)}
      </Block>
      <SceneNote />
    </GovPage>
  );
}

function Sources(p: { may: boolean }) {
  const { t } = useLocale();
  const { state } = useDemo();
  const { lang } = useLocale();
  const run = useGovDo();
  return (
    <Block id="law-sources" title={t("swIntelGov.lawTracked")}>
      <ul className={s.list}>
        {LAW_SOURCES.map((x) => {
          const c = lastChecked(state, x.id);
          return (
            <li key={x.id} className={s.card}>
              <div className={s.cardHead}>
                <h3 className={s.cardTitle}>{x.title}</h3>
                <span className={s.tag}>{x.body}</span>
              </div>
              <p className={s.muted}>
                <a href={x.url} target="_blank" rel="noopener noreferrer">
                  {x.url.length > 70 ? `${x.url.slice(0, 67)}...` : x.url}
                </a>
                {x.partial ? ` ${t("swIntelGov.lawPartial")}` : ""}
                {` · ${t("swIntelGov.lawSrcMeta", { note: x.note,
                  date: formatDate(x.readOn, lang) })}`}</p>
              <p>{c === null ? t("swIntelGov.lawNotChecked")
                : t("swIntelGov.lawChecked", { date: formatDate(c.on, lang),
                  note: CHECK_NOW_NOTE })}</p>
              {p.may && <CheckButton src={x} run={run} />}
            </li>);
        })}
      </ul>
    </Block>
  );
}

function CheckButton(p: { src: LawSource; run: ReturnType<typeof useGovDo> }) {
  const { t } = useLocale();
  return (
    <div className={s.row}>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => p.run({ kind: "law-check", sourceId: p.src.id },
          t("swIntelGov.lawCheckToast"))}>
        {t("swIntelGov.lawCheckNow")}</button>
    </div>
  );
}

function NewNote() {
  const { t } = useLocale();
  const run = useGovDo();
  const id = useId();
  const lib = useMemo(() => policyLibrary(), []);
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const [published, setPublished] = useState("");
  const [policyId, setPolicyId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [quote, setQuote] = useState("");
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const policy = lib.find((x) => x.id === policyId);
  const section = policy?.sections.find((x) => x.id === sectionId);
  const hits = quote.trim().length >= 20 ? suggestSections(quote) : [];
  const pick = (pid: string, sid: string): void => {
    setPolicyId(pid);
    setSectionId(sid);
    setText(lib.find((x) => x.id === pid)?.sections.find((x) =>
      x.id === sid)?.text ?? "");
  };
  const save = (): void => {
    const why = noteProblem({ title, link, published, policyId, quote })
      ?? (section === undefined ? t("swIntelGov.lawPickSection")
        : text.trim().length < 10 || text.trim() === section.text.trim()
          ? t("swIntelGov.lawWriteNew") : null);
    setErr(why);
    if (why !== null || section === undefined) return;
    run({ kind: "law-draft", note: { title: title.trim(), link: link.trim(),
      published, policyId, quote: quote.trim() }, sectionId,
    newText: text.trim() }, t("swIntelGov.lawDraftToast"));
    setTitle(""); setLink(""); setPublished(""); setQuote("");
    setPolicyId(""); setSectionId(""); setText("");
  };
  return (
    <Block id="law-new" title={t("swIntelGov.lawAddNote")}>
      <form className={s.form} aria-label={t("swIntelGov.lawAddNote")}
        onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label className={s.field} htmlFor={`${id}-t`}><span>
          {t("swIntelGov.lawFieldTitle")}</span>
          <input id={`${id}-t`} className={s.input} value={title}
            onChange={(e) => setTitle(e.target.value)} /></label>
        <label className={s.field} htmlFor={`${id}-l`}><span>
          {t("swIntelGov.lawFieldLink")}</span>
          <input id={`${id}-l`} className={s.input} inputMode="url"
            value={link} onChange={(e) => setLink(e.target.value)} />
        </label>
        <label className={s.field} htmlFor={`${id}-d`}><span>
          {t("swIntelGov.lawFieldDate")}</span>
          <input id={`${id}-d`} className={s.input} type="date"
            value={published} onChange={(e) => setPublished(e.target.value)}
          /></label>
        <label className={s.field} htmlFor={`${id}-q`}><span>
          {t("swIntelGov.lawFieldQuote")}</span>
          <textarea id={`${id}-q`} className={`${s.input} ${s.area}`}
            value={quote} onChange={(e) => setQuote(e.target.value)} />
        </label>
        {hits.length > 0 && (
          <div className={s.field}>
            <span>{t("swIntelGov.lawShares")}</span>
            <div className={s.row}>
              {hits.map((h) => (
                <button key={h.sectionId} type="button"
                  className={`${b.btn} ${b.secondary}`}
                  onClick={() => pick(h.policyId, h.sectionId)}>
                  {h.citation}</button>))}
            </div>
          </div>)}
        <label className={s.field} htmlFor={`${id}-p`}>
          <span>{t("swIntelGov.lawPolicy")}</span>
          <select id={`${id}-p`} className={s.input} value={policyId}
            onChange={(e) => { setPolicyId(e.target.value);
              setSectionId(""); setText(""); }}>
            <option value="">{t("swIntelGov.lawChoosePolicy")}</option>
            {lib.map((x) => <option key={x.id} value={x.id}>{x.title}
            </option>)}
          </select></label>
        {policy !== undefined && (
          <label className={s.field} htmlFor={`${id}-s`}><span>
            {t("swIntelGov.lawSection")}</span>
            <select id={`${id}-s`} className={s.input} value={sectionId}
              onChange={(e) => pick(policy.id, e.target.value)}>
              <option value="">{t("swIntelGov.lawChooseSection")}</option>
              {policy.sections.map((x) => <option key={x.id} value={x.id}>
                {x.number} {x.heading}</option>)}
            </select></label>)}
        {section !== undefined && (
          <label className={s.field} htmlFor={`${id}-n`}><span>
            {t("swIntelGov.lawNewWording")}</span>
            <textarea id={`${id}-n`} className={`${s.input} ${s.area}`}
              value={text} onChange={(e) => setText(e.target.value)} />
          </label>)}
        {err !== null && <p className={s.error} role="alert">{err}</p>}
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {t("swIntelGov.lawDraftBtn")}</button>
        </div>
      </form>
    </Block>
  );
}

function Draft(p: { d: LawDraft }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const run = useGovDo();
  const v = viewerOf(data, state);
  const e = p.d.event;
  const lib = policyLibrary();
  const policy = lib.find((x) => x.id === e.note.policyId);
  const section = policy?.sections.find((x) => x.id === e.sectionId);
  const parts = redline(section?.text ?? "", e.newText);
  const name = (id: string): string => data.employee(id).name.en;
  const so = p.d.signoff;
  const may = canAct(v, "lawwatch") && v.me !== e.by && so === null;
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>{e.note.title}</h3>
        <StatusPill tone={so === null ? "warn" : so.verdict === "approve"
          ? "done" : "stop"}>{so === null ? t("swIntelGov.lawStWaiting")
          : so.verdict === "approve" ? t("swIntelGov.lawStSigned")
            : t("swIntelGov.lawStDeclined")}</StatusPill>
      </div>
      <p className={s.muted}>{t("swIntelGov.lawDraftMeta", {
        policy: policy?.title ?? "", section: section?.number ?? "",
        who: name(e.by), on: formatDate(p.d.on, lang),
        published: formatDate(e.note.published, lang) })}{" · "}
        <a href={e.note.link} target="_blank" rel="noopener noreferrer">
          {t("swIntelGov.lawTheSource")}</a></p>
      <blockquote className={s.note}>{e.note.quote}</blockquote>
      {so !== null && so.verdict === "decline" && (
        <DeclineReason reason={so.reason} />)}
      <p aria-label={t("swIntelGov.lawRedline")} data-testid="redline">
        {parts.map((x, i) => x.type === "same" ? <span key={i}>{x.text}{" "}
        </span> : x.type === "del"
          ? <del key={i} className={s.del}>{x.text}{" "}</del>
          : <ins key={i} className={s.ins}>{x.text}{" "}</ins>)}
      </p>
      <p className={s.muted}>{t("swIntelGov.lawSuggestion")}</p>
      <div className={s.row}>
        {may && <>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => run({ kind: "law-signoff", draftSeq: p.d.seq,
              verdict: "approve" }, t("swIntelGov.lawSignToast"))}>
            {t("swIntelGov.signOff")}</button>
          <DeclineControl label={t("swIntelGov.decline")}
            className={`${b.btn} ${b.secondary}`}
            title={t("swIntelGov.lawDeclineTitle")}
            submitLabel={t("swIntelGov.decline")}
            onDecline={(reason) => run({ kind: "law-signoff",
              draftSeq: p.d.seq, verdict: "decline", reason },
            t("swIntelGov.lawDeclineToast"))} /></>}
        {so === null && v.me === e.by && canAct(v, "lawwatch") && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => dispatch({ type: "gov-unlog", seq: p.d.seq })}>
            {t("swIntelGov.lawTakeDraft")}</button>)}
        {so !== null && so.by === v.me && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => dispatch({ type: "gov-unlog", seq: so.seq })}>
            {t("swIntelGov.lawTakeDecision")}</button>)}
        {so === null && v.me === e.by && <span className={s.muted}>
          {t("swIntelGov.lawSomeoneElse")}</span>}
      </div>
    </li>
  );
}
