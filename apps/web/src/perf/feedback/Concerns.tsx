import { type FormEvent, useState } from "react";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit";
import { Empty, PageHead, StatusPill } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { nameOf, viewerOf } from "./common";
import css from "./feedback.module.css";
import { canSeeConcern } from "./selectors";
import type { FeedbackConcern, FeedbackSlice } from "./state";
import { fill, pick, W } from "./words";
import type { DemoData } from "../../demo/data/types";
import type { Lang } from "../../i18n/types";
import type { DemoState } from "../../demo/state";

/**
 * `#/perf-feedback/concerns`: HR's list of concerns. A concern is never
 * shown to a person it names, so HR sees only those that do not name
 * them. HR closes one with a note for the record.
 */
export function Concerns() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const me = viewerOf(state, data);
  if (me.role !== "hr") return <Empty title={pick(W.hrOnly, lang)} />;
  const rows = state.perfConcerns.filter((c) => canSeeConcern(c, me));
  return (
    <div className={t.page}>
      <PageHead title={pick(W.concernsTitle, lang)}
        lede={pick(W.concernsLede, lang)} />
      {rows.length === 0 ? (
        <Empty compact title={pick(W.noConcerns, lang)} />
      ) : (
        <ul className={css.list}>
          {rows.map((c) => (
            <ConcernItem key={c.id} c={c} data={data} lang={lang}
              state={state} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ConcernItem(p: { c: FeedbackConcern; data: DemoData;
  lang: Lang; state: DemoState }) {
  const { c, data, lang, state } = p;
  const { dispatch } = useDemo();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const about = aboutText(c, state.perfFeedback, data, lang);
  const close = (e: FormEvent) => {
    e.preventDefault();
    if (note.trim() === "") return setError(pick(W.needNote, lang));
    dispatch({ type: "fb-concern-close", id: c.id,
      by: viewerOf(state, data).id, role: state.role, note,
      at: data.people.asOf });
  };
  return (
    <Card as="li" variant="flat" pad="md" container>
      <p className={css.meta}>
        <StatusPill tone={c.status === "open" ? "warn" : "done"}>
          {pick(c.status === "open" ? W.open : W.closed, lang)}
        </StatusPill>{" "}
        {fill(pick(W.filedBy, lang), { name: nameOf(data, c.byId, lang),
          date: formatDate(c.on, lang) })}
      </p>
      <p className={css.meta}>{pick(W.aboutWord, lang)}: {about}</p>
      <p className={css.text}>{c.text}</p>
      {c.status === "closed" ? (
        <>
          <p className={css.text}>{c.note}</p>
          <p className={css.muted}>{fill(pick(W.closedBy, lang), {
            name: nameOf(data, c.closedById ?? "", lang),
            date: formatDate(c.closedOn ?? c.on, lang) })}</p>
        </>
      ) : (
        <form className={css.form} onSubmit={close} noValidate>
          <label className={css.field}>
            <span>{pick(W.closeNote, lang)}</span>
            <textarea rows={3} maxLength={600} value={note}
              onChange={(e) => setNote(e.target.value)} />
          </label>
          {error !== null && <p className={css.error} role="alert">
            {error}</p>}
          <div className={css.actions}>
            <Button type="submit">{pick(W.closeIt, lang)}</Button>
          </div>
        </form>
      )}
    </Card>
  );
}

/** What a concern is about, in words HR can act on. */
function aboutText(c: FeedbackConcern, entries: FeedbackSlice["perfFeedback"],
  data: DemoData, lang: Lang): string {
  if (c.about.kind === "person") {
    return nameOf(data, c.about.personId, lang);
  }
  const id = c.about.entryId;
  const e = entries.find((x) => x.id === id);
  if (e === undefined) return "";
  return fill(pick(W.entryLabel, lang), { id: e.id,
    from: nameOf(data, e.fromId, lang), to: nameOf(data, e.toId, lang) });
}
