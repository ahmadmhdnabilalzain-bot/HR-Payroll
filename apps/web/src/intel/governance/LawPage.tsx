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
  const { data, state } = useDemo();
  const v = viewerOf(data, state);
  const g = gate(v, "lawwatch");
  if (g !== "ok") return <NotOpen off={g === "off"} />;
  const drafts = lawDrafts(state);
  const waiting = drafts.filter((d) => d.signoff === null).length;
  return (
    <GovPage id="law-h" title="Law watch"
      state={waiting > 0 ? { word: `${String(waiting)} waiting`,
        tone: "warning" } : { word: "Up to date", tone: "success" }}
      lede="Official sources for the handbook, and suggested changes to
        the written policies when one of them moves. A person reads the
        source, a person writes the words, a second person signs off."
      back={{ label: "Governance", href: govHref() }}>
      <Strip items={[["Sources", LAW_SOURCES.length], ["Drafts", drafts
        .length], ["Waiting for sign-off", waiting]]} />
      <p className={s.note}>{REDLINE_NOTE} The demo reads no website: a
        browser page must not, and reading sources is a backend job.</p>
      <Sources may={canAct(v, "lawwatch")} />
      {canAct(v, "lawwatch") && <NewNote />}
      <Block id="law-drafts" title="Suggested changes">
        {drafts.length === 0 ? <SampleEmpty kind="drafts" compact
          title="No drafts yet"
          why="A suggested change shows here once a note is saved." /> : (
          <ul className={s.list}>
            {drafts.map((d) => <Draft key={d.seq} d={d} />)}
          </ul>)}
      </Block>
      <SceneNote />
    </GovPage>
  );
}

function Sources(p: { may: boolean }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const run = useGovDo();
  return (
    <Block id="law-sources" title="Tracked sources">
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
                {x.partial ? " (only part of the address is known: " +
                  "complete it before you rely on it)" : ""}
                {" · research note "}{x.note}{", read "}
                {formatDate(x.readOn, lang)}</p>
              <p>{c === null ? "Not checked by hand in this session."
                : `Checked by hand on ${formatDate(c.on, lang)}. ${
                  CHECK_NOW_NOTE}`}</p>
              {p.may && <CheckButton src={x} run={run} />}
            </li>);
        })}
      </ul>
    </Block>
  );
}

function CheckButton(p: { src: LawSource; run: ReturnType<typeof useGovDo> }) {
  return (
    <div className={s.row}>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => p.run({ kind: "law-check", sourceId: p.src.id },
          "Recorded as checked by hand. Nothing was fetched.")}>
        Check now</button>
    </div>
  );
}

function NewNote() {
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
      ?? (section === undefined ? "Pick the section of the policy."
        : text.trim().length < 10 || text.trim() === section.text.trim()
          ? "Write the new wording: it has to differ from the old." : null);
    setErr(why);
    if (why !== null || section === undefined) return;
    run({ kind: "law-draft", note: { title: title.trim(), link: link.trim(),
      published, policyId, quote: quote.trim() }, sectionId,
    newText: text.trim() }, "Draft saved for sign-off.");
    setTitle(""); setLink(""); setPublished(""); setQuote("");
    setPolicyId(""); setSectionId(""); setText("");
  };
  return (
    <Block id="law-new" title="Add a change note">
      <form className={s.form} aria-label="Add a change note"
        onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label className={s.field} htmlFor={`${id}-t`}><span>Title of the
          change</span>
          <input id={`${id}-t`} className={s.input} value={title}
            onChange={(e) => setTitle(e.target.value)} /></label>
        <label className={s.field} htmlFor={`${id}-l`}><span>Link to the
          official page</span>
          <input id={`${id}-l`} className={s.input} inputMode="url"
            value={link} onChange={(e) => setLink(e.target.value)} />
        </label>
        <label className={s.field} htmlFor={`${id}-d`}><span>Date it was
          published</span>
          <input id={`${id}-d`} className={s.input} type="date"
            value={published} onChange={(e) => setPublished(e.target.value)}
          /></label>
        <label className={s.field} htmlFor={`${id}-q`}><span>The source's
          own words (paste them)</span>
          <textarea id={`${id}-q`} className={`${s.input} ${s.area}`}
            value={quote} onChange={(e) => setQuote(e.target.value)} />
        </label>
        {hits.length > 0 && (
          <div className={s.field}>
            <span>Sections that share words with it</span>
            <div className={s.row}>
              {hits.map((h) => (
                <button key={h.sectionId} type="button"
                  className={`${b.btn} ${b.secondary}`}
                  onClick={() => pick(h.policyId, h.sectionId)}>
                  {h.citation}</button>))}
            </div>
          </div>)}
        <label className={s.field} htmlFor={`${id}-p`}><span>Policy</span>
          <select id={`${id}-p`} className={s.input} value={policyId}
            onChange={(e) => { setPolicyId(e.target.value);
              setSectionId(""); setText(""); }}>
            <option value="">Choose a policy</option>
            {lib.map((x) => <option key={x.id} value={x.id}>{x.title}
            </option>)}
          </select></label>
        {policy !== undefined && (
          <label className={s.field} htmlFor={`${id}-s`}><span>Section
          </span>
            <select id={`${id}-s`} className={s.input} value={sectionId}
              onChange={(e) => pick(policy.id, e.target.value)}>
              <option value="">Choose a section</option>
              {policy.sections.map((x) => <option key={x.id} value={x.id}>
                {x.number} {x.heading}</option>)}
            </select></label>)}
        {section !== undefined && (
          <label className={s.field} htmlFor={`${id}-n`}><span>New
            wording (you write it; the product writes no law text)</span>
            <textarea id={`${id}-n`} className={`${s.input} ${s.area}`}
              value={text} onChange={(e) => setText(e.target.value)} />
          </label>)}
        {err !== null && <p className={s.error} role="alert">{err}</p>}
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            Draft the redline</button>
        </div>
      </form>
    </Block>
  );
}

function Draft(p: { d: LawDraft }) {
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
          ? "done" : "stop"}>{so === null ? "Waiting for sign-off"
          : so.verdict === "approve" ? "Signed off: publish by hand"
            : "Declined"}</StatusPill>
      </div>
      <p className={s.muted}>{policy?.title}, section {section?.number}
        {" · drafted by "}{name(e.by)}{" on "}{formatDate(p.d.on, lang)}
        {" · published "}{formatDate(e.note.published, lang)}{" · "}
        <a href={e.note.link} target="_blank" rel="noopener noreferrer">
          the source</a></p>
      <blockquote className={s.note}>{e.note.quote}</blockquote>
      <p aria-label="Suggested redline" data-testid="redline">
        {parts.map((x, i) => x.type === "same" ? <span key={i}>{x.text}{" "}
        </span> : x.type === "del"
          ? <del key={i} className={s.del}>{x.text}{" "}</del>
          : <ins key={i} className={s.ins}>{x.text}{" "}</ins>)}
      </p>
      <p className={s.muted}>A suggestion. The stored policy is unchanged,
        and nothing is published.</p>
      <div className={s.row}>
        {may && <>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => run({ kind: "law-signoff", draftSeq: p.d.seq,
              verdict: "approve" }, "Signed off. Publish it by hand.")}>
            Sign off</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => run({ kind: "law-signoff", draftSeq: p.d.seq,
              verdict: "decline" }, "Declined.")}>Decline</button></>}
        {so === null && v.me === e.by && canAct(v, "lawwatch") && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => dispatch({ type: "gov-unlog", seq: p.d.seq })}>
            Take the draft back</button>)}
        {so !== null && so.by === v.me && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => dispatch({ type: "gov-unlog", seq: so.seq })}>
            Take my decision back</button>)}
        {so === null && v.me === e.by && <span className={s.muted}>
          Someone else signs it off: nobody signs their own draft.</span>}
      </div>
    </li>
  );
}
