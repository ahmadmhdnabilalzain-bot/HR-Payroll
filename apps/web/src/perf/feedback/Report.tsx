import { type FormEvent, useState } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit";
import { Empty, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { nameOf, viewerOf } from "./common";
import css from "./feedback.module.css";
import { canSeeEntry, lineManagerOf } from "./selectors";
import { fill, pick, W } from "./words";

/**
 * `#/perf-feedback/report/entry/<id>` and `/report/person/<id>`: anyone
 * may report misuse of the feature. The report goes to HR only and the
 * person named is not told. An entry must be one the reporter may read.
 */
export function Report(p: { kind: string; id: string }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const me = viewerOf(state, data);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [filed, setFiled] = useState(false);
  const entry = p.kind === "entry"
    ? state.perfFeedback.find((x) => String(x.id) === p.id) ?? null : null;
  const person = p.kind === "person"
    ? data.employees().find((x) => x.id === p.id) ?? null : null;
  const reachable = entry !== null
    ? canSeeEntry(entry, me, lineManagerOf(data)) : person !== null;
  if (!reachable) {
    return <Empty title={pick(W.nothingToReport, lang)} />;
  }
  const about = entry !== null ? fill(pick(W.entryLabel, lang),
    { id: entry.id, from: nameOf(data, entry.fromId, lang),
      to: nameOf(data, entry.toId, lang) }) : "";
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim() === "") return setError(pick(W.needText, lang));
    dispatch({ type: "fb-concern", by: me.id, text,
      about: entry !== null ? { kind: "entry", entryId: entry.id }
        : { kind: "person", personId: person?.id ?? "" },
      at: data.people.asOf });
    setFiled(true);
  };
  return (
    <div className={t.page}>
      <PageHead title={pick(W.reportTitle, lang)}
        lede={pick(W.reportLede, lang)} />
      {entry !== null ? (
        <p className={css.muted}>{pick(W.aboutEntry, lang)}: {about}</p>
      ) : (
        <p className={css.muted}>{fill(pick(W.aboutPerson, lang),
          { name: person?.name[lang] ?? "" })}</p>
      )}
      {filed ? (
        <p className={css.text} role="status">{pick(W.filed, lang)}</p>
      ) : (
        <Card pad="md" container>
        <form className={css.form} onSubmit={submit} noValidate>
          <label className={css.field}>
            <span>{pick(W.concernText, lang)}</span>
            <textarea rows={5} maxLength={800} value={text}
              onChange={(e) => setText(e.target.value)} />
            <span className={css.hint}>{pick(W.concernHint, lang)}</span>
          </label>
          {error !== null && <p className={css.error} role="alert">
            {error}</p>}
          <div className={css.actions}>
            <Button variant="primary" type="submit">{pick(W.fileIt, lang)}
            </Button>
          </div>
        </form>
        </Card>
      )}
    </div>
  );
}
