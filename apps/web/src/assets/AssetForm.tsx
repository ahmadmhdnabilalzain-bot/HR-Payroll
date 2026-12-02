import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import {
  AmountInput, Amt, Note, Page, plainAmt, tryAmt, Tabs,
} from "./Bits";
import { Card } from "../ui/kit";
import {
  CAT_IDS,
  catName,
  type Asset,
  type AssetInput,
  type CatId,
} from "./model";
import { whyNotAdd, whyNotRefigure } from "./rules";
import { monthlyAmounts } from "./schedule";
import type { Assets } from "./useAssets";
import { hasRun, settingOf, waitingRun } from "./world";
import { SEED_ASSETS } from "./seed";
import s from "./assets.module.css";

interface Form {
  tag: string;
  description: string;
  category: CatId;
  acquired: string;
  cost: string;
  residual: string;
  life: string;
  location: string;
  supplier: string;
}

const pct = (cost: string, p: number): string => {
  const n = tryAmt(cost);
  return n === null ? "" : plainAmt(Math.floor(n * p / 100));
};

function startOf(a: Assets, x: Asset | undefined): Form {
  if (x !== undefined) return { tag: x.tag, description: x.description,
    category: x.category, acquired: x.acquired, cost: plainAmt(x.cost),
    residual: plainAmt(x.residual), life: String(x.life),
    location: x.location, supplier: x.supplier };
  const set = settingOf(a.w, "computer");
  const n = SEED_ASSETS.length + a.state.assets.next.asset;
  return { tag: `FA-${String(n).padStart(4, "0")}`, description: "",
    category: "computer", acquired: a.today, cost: "", residual: "",
    life: String(set.life), location: "", supplier: "" };
}

/** The input a form makes, or null while a figure is not a number. */
export function inputOf(f: Form): AssetInput | null {
  const cost = tryAmt(f.cost);
  const residual = tryAmt(f.residual === "" ? "0" : f.residual);
  if (cost === null || residual === null) return null;
  return { tag: f.tag, description: f.description, category: f.category,
    acquired: f.acquired, cost, residual, life: Number(f.life),
    location: f.location, supplier: f.supplier };
}

/** `#/assets/new` and `#/assets/<id>/edit`. */
export function AssetForm(p: { a: Assets; id: string }) {
  const { a } = p;
  const { say, w, state } = a;
  const toast = useToast();
  const existing = w.assets.find((x) => x.id === p.id);
  const [f, setF] = useState<Form>(() => startOf(a, existing));
  const [err, setErr] = useState("");
  const mine = state.assets.assets.some((x) => x.id === p.id);
  const locked = existing !== undefined && (!mine || hasRun(w, p.id) ||
    waitingRun(w) !== undefined || existing.disposal !== null);
  const set = (k: keyof Form, v: string): void => setF({ ...f, [k]: v });
  const pickCategory = (c: CatId): void => {
    const x = settingOf(w, c);
    setF({ ...f, category: c, life: String(x.life),
      residual: pct(f.cost, x.residualPct) });
  };
  const input = inputOf(f);
  const m = input === null || !(input.life >= 1) ||
    input.residual > input.cost ? null : monthlyAmounts(input);
  const save = (): void => {
    if (input === null) { setErr(say("form.badFigure")); return; }
    if (existing === undefined) {
      const why = whyNotAdd(state, input, a.today);
      if (why !== null) { setErr(a.why(why)); return; }
      a.act({ type: "fa-asset-add", input, by: a.me, on: a.today });
      toast.show(say("form.added"));
      navigate("assets", `fa-${state.assets.next.asset}`);
      return;
    }
    const figures = locked ? null : input;
    const why = figures === null ? null
      : whyNotRefigure(state, existing.id, figures, a.today);
    if (why !== null) { setErr(a.why(why)); return; }
    if (f.description.trim() === "") { setErr(a.why("no-description"));
      return; }
    a.act({ type: "fa-asset-edit", id: existing.id, fields: {
      description: f.description, location: f.location,
      supplier: f.supplier }, figures, by: a.me, on: a.today });
    toast.show(say("form.saved"));
    navigate("assets", existing.id);
  };
  if (p.id !== "" && existing === undefined) {
    return <Page title={say("reg.title")}><Tabs at="register" say={say} />
      <p className={s.muted}>{say("asset.gone")}</p></Page>;
  }
  return (
    <Page title={say(existing === undefined ? "form.addTitle"
      : "form.editTitle")}>
      <Tabs at="register" say={say} />
      <p className={s.muted}>{say(existing === undefined ? "form.addNote"
        : locked ? "form.lockedNote" : "form.editNote")}</p>
      <Card container pad="md"><div className={s.form}>
        <div className={s.grid2}>
          <label className={s.field}>{say("form.tag")}
            <input value={f.tag} readOnly={locked}
              onChange={(e) => set("tag", e.target.value)} /></label>
          <label className={s.field}>{say("form.category")}
            <select value={f.category} disabled={locked}
              onChange={(e) => pickCategory(e.target.value as CatId)}>
              {CAT_IDS.map((c) => <option key={c} value={c}>
                {catName(c, a.lang)}</option>)}</select></label>
        </div>
        <label className={s.field}>{say("form.description")}
          <input value={f.description}
            onChange={(e) => set("description", e.target.value)} /></label>
        <div className={s.grid2}>
          <label className={s.field}>{say("form.acquired")}
            <input type="date" value={f.acquired} readOnly={locked}
              onChange={(e) => set("acquired", e.target.value)} /></label>
          <label className={s.field}>{say("form.life")}
            <input inputMode="numeric" dir="ltr" value={f.life}
              readOnly={locked}
              onChange={(e) => set("life", e.target.value)} /></label>
        </div>
        <div className={s.grid2}>
          {locked ? <p className={s.muted}>{say("form.costLocked")}</p> : (
            <>
              <AmountInput label={say("form.cost")} value={f.cost}
                onChange={(v) => setF({ ...f, cost: v, residual:
                  existing === undefined ? pct(v, settingOf(w, f.category)
                    .residualPct) : f.residual })} />
              <AmountInput label={say("form.residual")} value={f.residual}
                onChange={(v) => set("residual", v)} />
            </>)}
        </div>
        <label className={s.field}>{say("form.location")}
          <input value={f.location}
            onChange={(e) => set("location", e.target.value)} /></label>
        <label className={s.field}>{say("form.supplier")}
          <input value={f.supplier}
            onChange={(e) => set("supplier", e.target.value)} /></label>
        {m !== null && !locked && <Note>
          {say("form.preview", { n: input!.life })} <Amt n={m.each} />
          {m.last !== m.each && <> {say("form.previewLast")}
            {" "}<Amt n={m.last} /></>}
        </Note>}
        {existing === undefined && <Note>
          {say("form.postNote")}</Note>}
        {err !== "" && <p className={s.error} role="alert">{err}</p>}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={save}>{say(existing === undefined ? "form.add"
              : "form.save")}</button>
          <a className={`${b.btn} ${b.quiet}`} href={hrefOf("assets",
            existing === undefined ? "register" : existing.id)}>
            {say("cancel")}</a>
        </div>
      </div></Card>
    </Page>
  );
}
