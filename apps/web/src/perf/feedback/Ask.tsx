import { type FormEvent, useState } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { viewerOf } from "./common";
import css from "./feedback.module.css";
import { pick, W } from "./words";

/** `#/perf-feedback/ask`: a question to named colleagues. Each reply
 * becomes a normal feedback entry. */
export function Ask() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const me = viewerOf(state, data);
  const [picked, setPicked] = useState<string[]>([]);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const people = data.employees().filter((x) => x.id !== me.id);
  const toggle = (id: string) => setPicked((xs) => xs.includes(id)
    ? xs.filter((x) => x !== id) : [...xs, id]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (picked.length === 0) return setError(pick(W.needAsk, lang));
    if (question.trim() === "") return setError(pick(W.needQ, lang));
    dispatch({ type: "fb-request", by: me.id, askedIds: picked,
      question, at: data.people.asOf });
    toast.show(pick(W.askSent, lang));
    location.hash = "#/perf-feedback";
  };
  return (
    <div className={t.page}>
      <PageHead title={pick(W.askTitle, lang)} lede={pick(W.askLede, lang)} />
      <Card pad="md" container>
      <form className={css.form} onSubmit={submit} noValidate>
        <fieldset className={css.field}>
          <legend>{pick(W.askWho, lang)}</legend>
          <div className={css.choice}>
            {people.map((x) => (
              <label key={x.id}><input type="checkbox"
                checked={picked.includes(x.id)}
                onChange={() => toggle(x.id)} />{x.name[lang]}</label>
            ))}
          </div>
        </fieldset>
        <label className={css.field}>
          <span>{pick(W.question, lang)}</span>
          <textarea rows={3} maxLength={300} value={question}
            onChange={(e) => setQuestion(e.target.value)} />
          <span className={css.hint}>{pick(W.questionHint, lang)}</span>
        </label>
        {error !== null && <p className={css.error} role="alert">{error}</p>}
        <div className={css.actions}>
          <Button variant="primary" type="submit">{pick(W.askBtn, lang)}
          </Button>
        </div>
      </form>
      </Card>
    </div>
  );
}
