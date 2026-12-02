import { type FormEvent, useState } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Empty, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { goalsOf, nameOf, valuesOf, viewerOf } from "./common";
import css from "./feedback.module.css";
import { fill, pick, W } from "./words";

type Kind = "praise" | "suggestion";
type Who = "private" | "manager";

/**
 * `#/perf-feedback/give` (a new entry, to a colleague chosen here) and
 * `#/perf-feedback/reply/<requestId>` (the reply to a request, which
 * becomes a normal entry). Anyone may give; not to oneself.
 */
export function Give(p: { replyTo: number | null }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const me = viewerOf(state, data);
  const [to, setTo] = useState("");
  const [kind, setKind] = useState<Kind>("praise");
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [goal, setGoal] = useState("");
  const [who, setWho] = useState<Who>("private");
  const [error, setError] = useState<string | null>(null);
  const req = p.replyTo === null ? null :
    state.perfRequests.find((r) => r.id === p.replyTo) ?? null;
  if (p.replyTo !== null && (req === null || req.status === "answered" ||
    !req.askedIds.includes(me.id) || req.answeredIds.includes(me.id))) {
    return <Empty title={pick(W.notAsked, lang)} />;
  }
  const people = data.employees().filter((x) => x.id !== me.id);
  const values = valuesOf(state);
  const goals = goalsOf(data);
  const toggle = (id: string) => setPicked((xs) => xs.includes(id)
    ? xs.filter((x) => x !== id) : [...xs, id]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const target = req === null ? to : req.byId;
    if (target === "") return setError(pick(W.needTo, lang));
    if (target === me.id) return setError(pick(W.needSelf, lang));
    if (text.trim() === "") return setError(pick(W.needText, lang));
    const common = { by: me.id, kind, text, valueIds: picked,
      goalId: goal === "" ? null : goal, visibility: who,
      at: data.people.asOf };
    if (req !== null) {
      dispatch({ type: "fb-reply", requestId: req.id, ...common });
    } else {
      dispatch({ type: "fb-give", to: target, ...common });
    }
    toast.show(pick(W.sent, lang));
    location.hash = "#/perf-feedback";
  };
  return (
    <div className={t.page}>
      <PageHead title={pick(req === null ? W.giveTitle : W.replyTitle,
        lang)} lede={pick(W.giveLede, lang)} />
      <Card pad="md" container>
      <form className={css.form} onSubmit={submit} noValidate>
        {req !== null ? (
          <p className={css.muted}>{fill(pick(W.asked, lang), {
            name: nameOf(data, req.byId, lang), question: req.question })}
          </p>
        ) : (
          <label className={css.field}>
            <span>{pick(W.forWhom, lang)}</span>
            <select value={to} onChange={(e) => setTo(e.target.value)}>
              <option value="">{pick(W.choose, lang)}</option>
              {people.map((x) => (
                <option key={x.id} value={x.id}>{x.name[lang]}</option>
              ))}
            </select>
          </label>
        )}
        <fieldset className={css.field}>
          <legend>{pick(W.kind, lang)}</legend>
          <div className={css.choice}>
            <label><input type="radio" name="fb-kind" checked={kind ===
              "praise"} onChange={() => setKind("praise")} />
              {pick(W.praise, lang)}</label>
            <label><input type="radio" name="fb-kind" checked={kind ===
              "suggestion"} onChange={() => setKind("suggestion")} />
              {pick(W.suggestion, lang)}</label>
          </div>
        </fieldset>
        <label className={css.field}>
          <span>{pick(W.words, lang)}</span>
          <textarea rows={5} maxLength={600} value={text}
            onChange={(e) => setText(e.target.value)} />
          <span className={css.hint}>{pick(W.wordsHint, lang)}</span>
        </label>
        <fieldset className={css.field}>
          <legend>{pick(W.valuesPick, lang)}</legend>
          {values.length === 0 ? (
            <p className={css.muted}>{pick(W.noValues, lang)}</p>
          ) : (
            <div className={css.choice}>
              {values.map((v) => (
                <label key={v.id}><input type="checkbox"
                  checked={picked.includes(v.id)}
                  onChange={() => toggle(v.id)} />{v.name[lang]}</label>
              ))}
            </div>
          )}
        </fieldset>
        <label className={css.field}>
          <span>{pick(W.goalPick, lang)}</span>
          <select value={goal} onChange={(e) => setGoal(e.target.value)}>
            <option value="">{pick(W.noGoal, lang)}</option>
            {goals.map((g) => <option key={g.id} value={g.id}>{g.title}
            </option>)}
          </select>
        </label>
        <fieldset className={css.field}>
          <legend>{pick(W.who, lang)}</legend>
          <div className={css.choice}>
            <label><input type="radio" name="fb-who" checked={who ===
              "private"} onChange={() => setWho("private")} />
              {pick(W.visPrivate, lang)}</label>
            <label><input type="radio" name="fb-who" checked={who ===
              "manager"} onChange={() => setWho("manager")} />
              {pick(W.visManager, lang)}</label>
          </div>
        </fieldset>
        {error !== null && <p className={css.error} role="alert">{error}</p>}
        <div className={css.actions}>
          <Button variant="primary" type="submit">{pick(W.send, lang)}
          </Button>
        </div>
      </form>
      </Card>
    </div>
  );
}
