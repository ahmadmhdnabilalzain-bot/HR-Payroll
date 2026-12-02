import { useId, useState } from "react";
import { useDemo } from "../demo/state";
import { hrefOf } from "../demo/route";
import { meOf } from "../payrun/flow/view";
import { useOptionalToast } from "../ui/Toast";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import type { Params } from "./params";
import { useInsights, type InsightsApi } from "./useInsights";
import { periodOf, PERIODS, viewsOf, visibleTo, whyNot, type Period,
  type SavedView, type ViewDraft, type ViewWhy } from "./views";
import type { WordKey } from "./words";
import s from "./saved-views.module.css";
import l from "../ledger/ledger.module.css";

export interface ViewsApi {
  api: InsightsApi;
  me: string;
  /** Every view in force (for the owner checks). */
  all: SavedView[];
  /** Mine plus the shared ones. */
  visible: SavedView[];
  /** May this seat save, rename, share or delete (not read-only). */
  canSave: boolean;
  gm: boolean;
  check(e: ViewDraft): ViewWhy | null;
  /** Writes one step; returns the reason when refused (nothing is
   * written then). */
  act(e: ViewDraft): ViewWhy | null;
}

/** The saved views for the signed-in person. */
export function useViews(): ViewsApi {
  const api = useInsights();
  const { data: d, state, dispatch } = useDemo();
  const me = meOf(d, state);
  const gm = state.role === "gm";
  const all = viewsOf(state.insViews);
  const canSave = api.can("report");
  const full = (e: ViewDraft) => e.kind === "delete" ? { ...e, gm, by: me }
    : { ...e, by: me };
  const check = (e: ViewDraft): ViewWhy | null =>
    whyNot(state.insViews, full(e));
  return { api, me, all, visible: visibleTo(all, me), canSave, gm, check,
    act: (e) => {
      const why = check(e);
      if (why !== null) return why;
      dispatch({ type: "insights-views", event: { ...full(e),
        on: api.today } });
      return null;
    } };
}

/**
 * Saves the page's current settings as a named view. Embedded by the
 * analysis pages and by the website and social pages. A read-only seat
 * sees why it cannot; a refused name says why in words.
 */
export function SaveViewBar(p: { page: string; params: Params }) {
  const v = useViews();
  const { say } = v.api;
  const toast = useOptionalToast();
  const id = useId();
  const [name, setName] = useState("");
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState("");
  const draft: ViewDraft = { kind: "save", name, page: p.page,
    params: p.params };
  const why = v.check(draft);
  const show = tried || name.trim() !== "";
  const save = (): void => {
    setTried(true);
    if (v.act(draft) !== null) return;
    const text = say("v.bar.saved", { name: name.trim() });
    setDone(text);
    toast?.show(text);
    setName("");
    setTried(false);
  };
  return (
    <Card as="section" ariaLabel={say("v.bar.save")}
      className={s["bar"]}>
      <div className={l["field"]}>
        <label htmlFor={id}>{say("v.bar.name")}</label>
        <input id={id} className={l["input"]} value={name}
          maxLength={80} disabled={!v.canSave}
          aria-invalid={show && why !== null}
          onChange={(e) => { setName(e.target.value); setDone(""); }} />
      </div>
      <div className={l["acts"]}>
        <button type="button" className={`${b.btn} ${b.secondary} ` +
          s["save"]} disabled={!v.canSave} onClick={save}>
          {say("v.bar.save")}</button>
        <a className={`${b.btn} ${b.quiet}`} href={hrefOf("insights",
          "saved")}>{say("v.bar.go")}</a>
      </div>
      {!v.canSave && <p className={l["note"]} role="note">
        {say("v.bar.ro")}</p>}
      {v.canSave && show && why !== null && (
        <p className={l["alert"]} role="alert">{say(`why.${why}`)}</p>)}
      {done !== "" && <p className={l["note"]} role="status">{done}</p>}
    </Card>
  );
}

/** The period setting of the website and social pages. */
export function PeriodSelect(p: { value: Period; say: InsightsApi["say"];
  onChange: (v: Period) => void }) {
  const id = useId();
  return (
    <div className={l["field"]}>
      <label htmlFor={id}>{p.say("v.pd.label")}</label>
      <select id={id} className={l["select"]} value={p.value}
        onChange={(e) => p.onChange(periodOf(e.target.value))}>
        {PERIODS.map((k) => (<option key={k} value={k}>
          {p.say(`v.pd.${k}` as WordKey)}</option>))}
      </select>
      <span className={l["note"]}>{p.say("v.pd.note")}</span>
    </div>
  );
}
