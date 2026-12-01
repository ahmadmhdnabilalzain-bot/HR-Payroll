import { useState } from "react";
import type { CandidateStage } from "../demo/data/moves-types";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { STAGE_KEY } from "../recruiting/cand";
import { hubHref } from "../recruiting/nav";
import s from "../recruiting/recruiting.module.css";
import b from "../ui/button.module.css";
import { RowLink } from "../ui/RowLink";
import { PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { ChangeRows } from "./ChangeRows";
import { savedFor, tagsOf, type Stamp, type SearchSave } from "./entries";
import { cleanTag, keyOf, SEARCHES_PER_VIEWER, searchOk, STAGES }
  from "./rules";
import { filterCands, seenCandidates, tagCounts } from "./view";
import { sayIn } from "./words";

/**
 * `#/people/recruiting/tags`: the tags in use with their counts, a search
 * by name or tag, the candidate list it filters, and the viewer's saved
 * searches. Only candidates the viewer may open are counted or listed.
 */
export function TagsScreen() {
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const say = sayIn(lang);
  const toast = useToast();
  const [text, setText] = useState("");
  const [stage, setStage] = useState("");
  const [keys, setKeys] = useState<string[]>([]);
  const [name, setName] = useState("");
  const who: Stamp = { by: personFor(data, state.role), role: state.role,
    at: data.hiring.asOf };
  const log = state.candTagLog;
  const seen = seenCandidates(data, state);
  const counts = tagCounts(log, seen);
  const live = keys.filter((k) => counts.some((x) => x.key === k));
  const picked = counts.filter((x) => live.includes(x.key)).map((x) => x.tag);
  const rows = filterCands(seen, log, { text, tagKeys: live, stage });
  const mine = savedFor(log, who);
  const full = mine.length >= SEARCHES_PER_VIEWER;
  const canSave = !full && searchOk(name, text, picked, stage);
  const clear = text === "" && stage === "" && live.length === 0;
  const stageWord = (st: string): string => st in STAGE_KEY
    ? t(STAGE_KEY[st as CandidateStage]) : st;
  const undo = (id: number): void => dispatch({ type: "candtag-undo", id,
    st: who });
  const save = (): void => {
    if (!canSave) return;
    const id = state.nextCandTag;
    dispatch({ type: "candtag-search-save", name, query: text, tags: picked,
      stage, st: who });
    toast.show(say("toast.saved", { name: cleanTag(name) }),
      () => undo(id));
    setName("");
  };
  const open = (x: SearchSave): void => {
    setText(x.query);
    setStage(x.stage);
    setKeys(x.tags.map(keyOf));
  };
  const del = (x: SearchSave): void => {
    const id = state.nextCandTag;
    dispatch({ type: "candtag-search-delete", saveId: x.id, st: who });
    toast.show(say("toast.deleted", { name: x.name }), () => undo(id));
  };
  return (
    <section className={s.page} aria-labelledby="ct-h">
      <PageHead id="ct-h" title={say("title")} lede={say("lede")}
        back={{ label: t("swRecruiting.listBack"), href: hubHref() }} />
      <form className={s.group} role="search" onSubmit={(e) =>
        e.preventDefault()}>
        <label className={s.field}>{say("search.label")}
          <input type="search" value={text} autoComplete="off"
            onChange={(e) => setText(e.target.value)} /></label>
        <label className={s.field}>{say("stage.label")}
          <select value={stage} onChange={(e) => setStage(
            e.target.value)}>
            <option value="">{say("stage.any")}</option>
            {STAGES.map((x) => <option key={x} value={x}>{t(
              STAGE_KEY[x])}</option>)}
          </select></label>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={clear} onClick={() => { setText(""); setStage("");
            setKeys([]); }}>{say("clear")}</button>
      </form>
      <div className={s.group}>
        <h2 className={s.h3}>{say("tags.title")}</h2>
        {counts.length === 0 ? <p className={s.quiet}>{say("tags.none")}</p>
          : (
          <div className={s.row}>
            {counts.map((x) => {
              const on = live.includes(x.key);
              return (
                <button key={x.key} type="button" aria-pressed={on}
                  className={`${b.btn} ${on ? b.primary : b.secondary}`}
                  onClick={() => setKeys(on ? keys.filter((k) => k !== x.key)
                    : [...keys, x.key])}>{say("tags.count", { tag: x.tag,
                  n: x.n })}</button>
              );
            })}
          </div>
        )}
      </div>
      <div className={s.group}>
        <h2 className={s.h3}>{say("list.title")}</h2>
        <p className={s.quiet}>{say("count.shown", { n: rows.length,
          all: seen.length })}</p>
        {rows.length === 0 ? <p className={s.quiet}>{say("list.none")}</p>
          : (
          <ul className={s.chain}>
            {rows.map((c) => {
              const tags = tagsOf(log, c.id);
              return (
                <li key={c.id}>
                  <RowLink href={itemHref("rec-candidate", c.id)}>
                    <span>{c.name}</span>{" "}
                    <span className={s.quiet}>{t(STAGE_KEY[c.stageNow])}{
                      tags.length > 0 ? `, ${tags.join(", ")}` : ""}</span>
                  </RowLink>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <form className={s.group} aria-labelledby="ct-save" onSubmit={(e) => {
        e.preventDefault();
        save();
      }}>
        <h2 id="ct-save" className={s.h3}>{say("save.title")}</h2>
        <label className={s.field}>{say("save.name")}
          <input value={name} autoComplete="off" onChange={(e) =>
            setName(e.target.value)} /></label>
        <p className={s.quiet}>{say("save.help")}</p>
        {full && <p className={s.warn}>{say("save.full", {
          max: SEARCHES_PER_VIEWER })}</p>}
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!canSave}>{say(
            "save.button")}</button>
        </div>
      </form>
      <div className={s.group}>
        <h2 className={s.h3}>{say("saved.title")}</h2>
        {mine.length === 0 ? <p className={s.quiet}>{say("saved.none")}</p>
          : (
          <ul className={s.chain}>
            {mine.map((x) => {
              const parts = [
                x.query !== "" ? say("crit.text", { text: x.query }) : "",
                x.tags.length > 0 ? say("crit.tags", { tags:
                  x.tags.join(", ") }) : "",
                x.stage !== "" ? say("crit.stage", { stage: stageWord(
                  x.stage) }) : "",
              ].filter((p) => p !== "");
              return (
                <li key={x.id}><span>{x.name}</span>{" "}
                  <span className={s.quiet}>{parts.join("; ")}</span>
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    onClick={() => open(x)}>{say("saved.open")}</button>
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => del(x)}>{say("saved.delete")}</button>
                </li>
              );
            })}
          </ul>
        )}
        <p className={s.quiet}>{say("changes.search")}</p>
        <ChangeRows log={log} canUndo who={who} onUndo={undo}
          entries={log.filter((e) => (e.kind === "search-save" ||
            e.kind === "search-delete") && e.by === who.by &&
            e.role === who.role)} />
      </div>
    </section>
  );
}
