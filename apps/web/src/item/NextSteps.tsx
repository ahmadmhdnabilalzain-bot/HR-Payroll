import { useId, useState } from "react";
import { useDemo } from "../demo/state";
import { personFor, visibleIds } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { AssignSheet } from "../ops/TaskParts";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Sheet } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { stepAudit, STEP_WORD, sendStep, stepsFor, suggestion, draftFor,
  type StepKind } from "./steps";
import type { ItemModel } from "./types";
import { jobOf, nameOf } from "./util";
import s from "./item.module.css";

/**
 * "And then what?" The next steps on an item, all inside the app:
 * one tap sends the prepared reminder to whoever owns it; the other
 * steps open a draft that is already filled in. Nothing is emailed
 * and nobody has to be phoned.
 */
export function NextSteps(p: { m: ItemModel }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const [open, setOpen] = useState<StepKind | "assign" | null>(null);
  const m = p.m;
  const kinds = stepsFor(data, state, m);
  const sug = suggestion(data, state, m);
  const me = personFor(data, state.role);
  const canAssign = !state.readOnly && m.state === "open" &&
    (state.role === "hr" || state.role === "gm" ||
      state.role === "manager");
  if (kinds.length === 0 && !canAssign) return null;
  const send = (kind: StepKind, to: string | null, text: string): void => {
    for (const a of sendStep(data, state, m, kind, to, text)) dispatch(a);
    toast.show(kind === "note" ? t("swMisc.itemNoteAdded")
      : t("swMisc.itemSentTo", { name: nameOf(data, to) }));
  };
  return (
    <Card as="section" pad="md" labelledBy="item-next" className={s.block}>
      <SectionHeader level={2} id="item-next"
        title={t("swMisc.itemWhatNext")} />
      {sug !== null && (
        <div className={s.suggest}>
          <p>
            {sug.stake === "informed" ? `${t("swMisc.itemJobHandling",
              { job: jobOf(data, sug.to) })} ` : ""}
            {t("swMisc.itemSuggested", { name: nameOf(data, sug.to) })}
          </p>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => send("remind", sug.to, sug.draft.text)}>
            {t("swMisc.itemRemind", { name: nameOf(data, sug.to) })}
          </button>
        </div>
      )}
      <div className={s.row}>
        {canAssign && <button type="button" className={`${b.btn} ` +
          b.secondary} onClick={() => setOpen("assign")}>
          {t("swMisc.itemAssign")}</button>}
        {kinds.map((k) => (
          <button key={k} type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setOpen(k)}>{STEP_WORD[k].button}</button>
        ))}
      </div>
      {open !== null && open !== "assign" && (
        <Compose key={open} m={m} kind={open} onClose={() => setOpen(null)}
          onSend={send} />
      )}
      <AssignSheet open={open === "assign"} onClose={() => setOpen(null)}
        people={[...visibleIds(data, state)].filter((x) => x !== me)}
        assignee={m.personId ?? undefined} title={m.title}
        linkedTo={m.personId === null ? null : { type: "person",
          id: m.personId }}
        onGiven={(_id, to, title) => dispatch({ type: "audit-append",
          entry: { ...stepAudit(data, state, m, "note", to, ""),
            action: "item.assigned", summary: `${nameOf(data,
              personFor(data, state.role))} gave ${nameOf(data, to)} a ` +
              `task on ${m.title}: ${title}` } })} />
    </Card>
  );
}

function Compose(p: { m: ItemModel; kind: StepKind; onClose(): void;
  onSend(k: StepKind, to: string | null, text: string): void }) {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const draft = draftFor(data, state, p.m, p.kind);
  const [to, setTo] = useState(draft.to[0] ?? "");
  const [text, setText] = useState(draft.text);
  const id = { to: useId(), text: useId() };
  const note = p.kind === "note";
  const ok = text.trim() !== "" && (note || to !== "");
  return (
    <Sheet open title={note ? t("swMisc.itemAddNote") :
      STEP_WORD[p.kind].button}
      onClose={p.onClose}>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        p.onSend(p.kind, note ? null : to, text);
        p.onClose();
      }}>
        {!note && (
          <>
            <label htmlFor={id.to}>To</label>
            <select id={id.to} value={to} onChange={(e) =>
              setTo(e.target.value)}>
              {draft.to.map((x) => <option key={x} value={x}>
                {nameOf(data, x)}, {jobOf(data, x)}</option>)}
            </select>
          </>
        )}
        <label htmlFor={id.text}>{note ? t("swMisc.itemNote") :
          t("swMisc.itemMessage")}</label>
        <textarea id={id.text} rows={4} value={text}
          onChange={(e) => setText(e.target.value)} />
        <p className={s.quiet}>{note ? t("swMisc.itemNoteKept") :
          t("swMisc.itemDraftNote")}
        </p>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!ok}>{STEP_WORD[p.kind].send}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={p.onClose}>{t("swMisc.itemCancel")}</button>
        </div>
      </form>
    </Sheet>
  );
}
