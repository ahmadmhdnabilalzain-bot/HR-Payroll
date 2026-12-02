import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import { formatMonth } from "../i18n/format";
import { rejectedLines } from "../payrun/flow/model";
import { CURRENT } from "../recon/model";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { plainAmt } from "../payables/util";
import { AmountInput, NotPayroll, Page, tryAmt } from "./bits";
import {
  OTHER_TYPES,
  RECT_REASONS,
  stateOf,
  whyNotInput,
  type OtherInput,
  type OtherType,
  type Rect,
} from "./model";
import type { Other } from "./useOther";
import s from "./otherpay.module.css";

/* Nothing is pre-chosen: the type starts on the placeholder, which the
 * model's type check reports as "bad-type" until one is picked. */
const UNCHOSEN = "" as OtherType;
const FIRST: OtherInput = { type: UNCHOSEN, payee: "", amount: 0,
  note: "", runMonth: null, line: null, rect: null };

/**
 * Start or change a draft Other payment. HR only. A rectification names
 * the run it corrects and why: a line the institution returned (the
 * amount is that line's own and cannot be changed), or an error found
 * in a paid run.
 */
export function OtherForm(p: { o: Other; id: string }) {
  const { o } = p;
  const { say, state, data, lang } = o;
  const toast = useToast();
  const old = state.otherPay.items.find((x) => x.id === p.id);
  const start: OtherInput = old === undefined ? FIRST : { type: old.type,
    payee: old.payee, amount: old.amount, note: old.note,
    runMonth: old.runMonth, line: old.line, rect: old.rect };
  const [f, setF] = useState<OtherInput>(start);
  const [text, setText] = useState(f.amount === 0 ? ""
    : plainAmt(f.amount));
  const [msg, setMsg] = useState<string | null>(null);
  const back = rejectedLines(state.runFlow);
  const people = data.people.people().filter((x) => x.status !== "left");
  const rect = f.type === "rectification";
  const line = back.find((x) => x.line === f.line);
  const fixed = rect && f.rect === "rejected-line" && line !== undefined;
  const set = (patch: Partial<OtherInput>): void =>
    setF((x) => ({ ...x, ...patch }));
  if (o.seat !== "hr" || (old !== undefined && stateOf(old) !== "draft")) {
    return (
      <Page title={say("na.title")}>
        <p className={s.note}>{say("form.hrOnly")}</p>
      </Page>
    );
  }
  const pickLine = (no: string): void => {
    const l = back.find((x) => x.line === Number(no));
    const who = l === undefined ? undefined : people.find((x) =>
      x.name.en === l.name);
    set({ line: l === undefined ? null : l.line, payee: who?.id ?? "",
      amount: l?.fils ?? 0 });
    setText(l === undefined ? "" : plainAmt(l.fils));
  };
  const save = (): void => {
    const amount = fixed ? f.amount : tryAmt(text);
    const input: OtherInput = { ...f, amount: amount ?? 0,
      runMonth: rect ? CURRENT : null,
      line: rect && f.rect === "rejected-line" ? f.line : null,
      rect: rect ? f.rect : null };
    const why = amount === null ? "bad-amount"
      : whyNotInput(input, back, state.otherPay.items, p.id,
        state.runFlow.file !== null);
    if (why !== null) {
      setMsg(say(`why.${why}`));
      return;
    }
    o.act({ type: "op-save", id: p.id, input, by: o.me, on: o.stamp() });
    toast.show(say("toast.saved"));
    navigate("otherpay");
  };
  return (
    <Page title={p.id === "" ? say("form.new") : say("form.edit")}
      up={say("list.title")}>
      <p><NotPayroll say={say} /></p>
      <p className={s.honest}>{say("list.honest")}</p>
      <div className={s.form}>
        <label className={s.field}>{say("form.type")}
          <select value={f.type} onChange={(e) => set({
            type: e.target.value as OtherType, rect: null, line: null })}>
            <option value="" disabled>{say("form.choose")}</option>
            {OTHER_TYPES.map((t) => (
              <option key={t} value={t}>{say(`type.${t}`)}</option>))}
          </select></label>
        {rect && (
          <>
            <p className={s.muted}>{say("form.run", { month: formatMonth(
              CURRENT, lang) })}</p>
            <label className={s.field}>{say("form.rectWhy")}
              <select value={f.rect ?? ""} onChange={(e) => set({
                rect: e.target.value === "" ? null
                  : e.target.value as Rect, line: null })}>
                <option value="">{say("form.choose")}</option>
                {RECT_REASONS.map((r) => (
                  <option key={r} value={r}>{say(`rect.${r}`)}</option>))}
              </select></label>
            {f.rect === "rejected-line" && (
              <label className={s.field}>{say("form.line")}
                <select value={f.line ?? ""}
                  onChange={(e) => pickLine(e.target.value)}>
                  <option value="">{say("form.choose")}</option>
                  {back.map((l) => (
                    <option key={l.line} value={l.line}>
                      {l.line}: {l.name}</option>))}
                </select></label>
            )}
          </>
        )}
        <label className={s.field}>{say("form.payee")}
          <select value={f.payee} disabled={fixed}
            onChange={(e) => set({ payee: e.target.value })}>
            <option value="">{say("form.choose")}</option>
            {people.map((x) => (
              <option key={x.id} value={x.id}>{x.name[lang]}</option>))}
          </select></label>
        <AmountInput label={say("form.amount")} value={text}
          readOnly={fixed} onChange={setText} />
        <label className={s.field}>{say("form.note")}
          <textarea value={f.note} maxLength={300}
            onChange={(e) => set({ note: e.target.value })} /></label>
        {msg !== null && <p className={s.error} role="alert">{msg}</p>}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={save}>{say("act.save")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("otherpay")}>{say("act.cancel")}</a>
        </div>
      </div>
    </Page>
  );
}
