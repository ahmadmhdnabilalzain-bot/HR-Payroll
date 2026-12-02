import { useState, type FormEvent } from "react";
import { useDemo } from "../demo/state";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { commentWhy, isResolved, threadOf, type Side } from "./model";
import { useWork } from "./useWork";
import s from "./accountant.module.css";

/**
 * The comments on one shared item, oldest first, and a box to add one.
 * The accountant writes as the accountant; the finance side writes as
 * finance and may mark the thread resolved. Nothing is ever edited; a
 * comment can be taken back at once (an undo and its own audit line).
 */
export function Thread(p: { shareId: string; side: Side }) {
  const { state, dispatch } = useDemo();
  const w = useWork();
  const toast = useToast();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const say = w.say;
  const all = threadOf(state.acctComments, p.shareId);
  const resolved = isResolved(state.acctResolved, p.shareId);
  const author = p.side === "accountant" ? w.grant?.name ?? "" : w.name;
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    const why = commentWhy(text);
    if (why !== null) return setError(say(why === "empty" ? "c.empty2"
      : "c.long"));
    const id = `acct-cmt-${state.nextAcct}`;
    dispatch({ type: "acct-comment", shareId: p.shareId, side: p.side,
      by: author, on: w.date(w.today), text });
    toast.show(say("c.added"), () => dispatch({ type: "acct-uncomment",
      id }));
    setText("");
    setError(null);
  };
  return (
    <Card container as="section" pad="md" ariaLabel={say("c.title")}>
      <div className={s.acts}>
        <SectionHeader level={2} title={say("c.title")} count={
          <StatusChip tone={resolved ? "positive" : "attention"}>
            {resolved ? say("c.resolved") : say("c.open")}</StatusChip>} />
        {p.side === "finance" && w.manage && all.length > 0 && (
          <button type="button" className={`${b.btn} ${b.secondary} ${
            s.tap}`} onClick={() => {
            dispatch({ type: resolved ? "acct-reopen" : "acct-resolve",
              shareId: p.shareId });
          }}>{say(resolved ? "c.reopen" : "c.resolve")}</button>
        )}
      </div>
      {all.length === 0 ? <p className={s.note}>{say("c.empty")}</p> : (
        <ul className={s.thread}>
          {all.map((c) => (
            <Card key={c.id} as="li" pad="sm" informational
              variant={c.side === "finance" ? "tinted" : "flat"}
              tone={c.side === "finance" ? "accent" : undefined}
              className={s.comment}>
              <span className={s.who}>{say("c.line", { by: w.who(c.by),
                side: say(c.side === "accountant" ? "c.accountant"
                  : "c.finance"), on: w.day(c.on) })}</span>
              <p className={s.text}>{c.text}</p>
            </Card>
          ))}
        </ul>
      )}
      {(p.side === "accountant" || w.manage) && (
        <form className={s.form} onSubmit={submit} noValidate>
          <label className={s.field}>
            <span>{say(p.side === "accountant" ? "c.box" : "c.replyBox")}
            </span>
            <textarea className={s.area} value={text} onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }} />
          </label>
          {error !== null && <p className={s.alert} role="alert">{error}</p>}
          <div className={s.acts}>
            <button type="submit" className={`${b.btn} ${b.primary} ${
              s.tap}`}>{say(p.side === "accountant" ? "c.add"
              : "c.reply")}</button>
          </div>
        </form>
      )}
    </Card>
  );
}
