import { Skeleton, SkeletonGroup } from "../../ui/Skeleton";
import { Suspense, useState } from "react";
import { hrefOf, navigate } from "../../demo/route";
import { parseAmountInput } from "../../i18n/amount-input";
import { amountsHidden, MONEY_MASK } from "../../ui/mask";
import { useToast } from "../../ui/Toast";
import { Page } from "./bits";
import { useElPeople } from "./load";
import {
  blankInput,
  EL_KINDS,
  FREQUENCIES,
  inputOf,
  whyNotInput,
  type ElInput,
  type ElKind,
} from "./model";
import { nextElId } from "./state";
import type { El } from "./useEl";
import b from "../../ui/button.module.css";
import s from "./elements.module.css";
import { Card } from "../../ui/kit";

/** Whole fils from a typed amount; -1 when it is not one. */
function filsOf(text: string): number {
  try {
    const n = Number(parseAmountInput(text));
    return Number.isSafeInteger(n) ? n : -1;
  } catch {
    return -1;
  }
}

const aed = (f: number): string => f <= 0 ? ""
  : `${Math.floor(f / 100)}.${String(f % 100).padStart(2, "0")}`;

/** Units in hundredths from "1.5"; -1 when not a number. */
function hundredths(text: string): number {
  if (!/^\d+(\.\d{1,2})?$/.test(text.trim())) return -1;
  const [w, f = ""] = text.trim().split(".");
  return Number(w) * 100 + Number(f.padEnd(2, "0"));
}

function Fields(p: { o: El; start: ElInput; id: string }) {
  const { o } = p;
  const toast = useToast();
  const hidden = amountsHidden(o.state);
  const people = o.data.employees();
  const [i, setI] = useState<ElInput>(p.start);
  const [amount, setAmount] = useState(aed(p.start.amount));
  const [units, setUnits] = useState(String(p.start.unitsX100 / 100));
  const [tried, setTried] = useState(false);
  const input: ElInput = { ...i, amount: filsOf(amount),
    unitsX100: i.kind === "unit" ? hundredths(units) : 0 };
  const why = whyNotInput(input);
  const set = (patch: Partial<ElInput>) => setI({ ...i, ...patch });
  const save = () => {
    setTried(true);
    if (why !== null) return;
    if (p.id === "") {
      const id = nextElId(o.state.payElements.seq);
      o.act({ type: "pel-create", input, by: o.me, on: o.stamp() });
      toast.show(o.say("toast.created", { id }));
      navigate("payelements", id);
    } else {
      o.act({ type: "pel-change", id: p.id, input, by: o.me,
        on: o.stamp() });
      toast.show(o.say("toast.changed", { id: p.id }));
      navigate("payelements", p.id);
    }
  };
  return (
    <Card pad="none" container>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        save();
      }}>
        <label className={s.field}>{o.say("form.person")}
          <select value={i.employeeId}
            onChange={(e) => set({ employeeId: e.target.value })}>
            <option value="">{o.say("form.pick")}</option>
            {people.map((x) => <option key={x.id} value={x.id}>
              {x.name[o.lang]}</option>)}
          </select></label>
        <label className={s.field}>{o.say("form.label")}
          <input value={i.label} maxLength={60}
            onChange={(e) => set({ label: e.target.value })} /></label>
        <label className={s.field}>{o.say("form.kind")}
          <select value={i.kind}
            onChange={(e) => set({ kind: e.target.value as ElKind })}>
            {EL_KINDS.map((k) => <option key={k} value={k}>
              {o.say(`kind.${k}`)}</option>)}
          </select></label>
        <label className={s.field}>{o.say(`form.amount.${i.kind}`)}
          <input value={hidden ? MONEY_MASK : amount} readOnly={hidden}
            inputMode="decimal" dir="ltr"
            onChange={(e) => setAmount(e.target.value)} /></label>
        {i.kind === "recurring" && (
          <label className={s.field}>{o.say("form.frequency")}
            <select value={i.frequency} onChange={(e) => set({
              frequency: e.target.value as ElInput["frequency"] })}>
              {FREQUENCIES.map((f) => <option key={f} value={f}>
                {o.say(`freq.${f}`)}</option>)}
            </select></label>)}
        {i.kind === "unit" && (
          <>
            <label className={s.field}>{o.say("form.unit")}
              <input value={i.unit} maxLength={30}
                onChange={(e) => set({ unit: e.target.value })} /></label>
            <label className={s.field}>{o.say("form.units")}
              <input value={units} inputMode="decimal" dir="ltr"
                onChange={(e) => setUnits(e.target.value)} /></label>
          </>)}
        {i.kind === "air-ticket" && (
          <>
            <label className={s.field}>{o.say("form.every")}
              <select value={i.every} onChange={(e) => set({
                every: e.target.value as ElInput["every"] })}>
                <option value="yearly">{o.say("freq.yearly")}</option>
                <option value="biennial">{o.say("freq.biennial")}</option>
              </select></label>
            <label className={s.field}>{o.say("form.mode")}
              <select value={i.mode} onChange={(e) => set({
                mode: e.target.value as ElInput["mode"] })}>
                <option value="spread">{o.say("mode.spread")}</option>
                <option value="in-month">{o.say("mode.in-month")}</option>
              </select></label>
          </>)}
        {i.kind === "basic-from-gross" && (
          <fieldset className={s.split}>
            <legend>{o.say("form.split")}</legend>
            {i.parts.map((part, n) => (
              <label key={part.code} className={s.field}>{part.label}
                <input value={String(part.bps / 100)} inputMode="decimal"
                  dir="ltr" onChange={(e) => {
                    const v = hundredths(e.target.value);
                    set({ parts: i.parts.map((x, k) => k === n
                      ? { ...x, bps: v < 0 ? 0 : v } : x) });
                  }} /></label>))}
          </fieldset>)}
        <label className={s.field}>{o.say("form.start")}
          <input type="month" value={i.start} dir="ltr"
            onChange={(e) => set({ start: e.target.value })} /></label>
        <label className={s.field}>{o.say("form.end")}
          <input type="month" value={i.end ?? ""} dir="ltr"
            onChange={(e) => set({ end: e.target.value === "" ? null
              : e.target.value })} /></label>
        {tried && why !== null && (
          <p className={s.error} role="alert">{o.say(`why.${why === "ended"
            || why === "not-found" || why === "seat" ? "amount" : why}`)}</p>)}
        <p className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {o.say("act.save")}</button>
          <a className={`${b.btn} ${b.secondary}`} href={p.id === ""
            ? hrefOf("payelements") : hrefOf("payelements", p.id)}>
            {o.say("act.cancel")}</a>
        </p>
      </form>
    </Card>
  );
}

function NewFields(p: { o: El }) {
  const key = useElPeople().next.key;
  return <Fields o={p.o} start={blankInput(key)} id="" />;
}

/** `#/payelements/new` and `#/payelements/<id>/edit`: HR only. */
export function ElementForm(p: { o: El; id: string }) {
  const { o } = p;
  const r = o.state.payElements.items.find((x) => x.id === p.id);
  const title = p.id === "" ? o.say("form.new")
    : o.say("form.edit", { id: p.id });
  if (!o.canEdit || (p.id !== "" && (r === undefined || r.ended !== null))) {
    return (
      <Page title={title}>
        <p className={s.muted}>{!o.canEdit ? o.say("form.hrOnly")
          : r === undefined ? o.say("page.notFound")
          : o.say("form.endedNote")}</p>
        <p><a href={hrefOf("payelements")}>{o.say("act.back")}</a></p>
      </Page>
    );
  }
  return (
    <Page title={title}>
      {r === undefined ? (
        <Suspense fallback={<SkeletonGroup><Skeleton /></SkeletonGroup>}>
          <NewFields o={o} />
        </Suspense>
      ) : <Fields o={o} start={inputOf(r)} id={r.id} />}
    </Page>
  );
}
