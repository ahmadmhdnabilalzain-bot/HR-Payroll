import { Labelled } from "../Labelled";
import { useState } from "react";
import type { Role } from "../../demo/state";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { useMakerChecker } from "../../demo/makerChecker";
import b from "../../ui/button.module.css";
import { Avatar, Card, SectionHeader } from "../../ui/kit";
import { Empty } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { cleanShare } from "./state";
import type { BuilderDataset, ReportDef, SavedReport } from "./types";
import { shareableRoles, viewName, visibleViews } from "./views";
import s from "./viewsPanel.module.css";
import { useWV, type WVKey } from "./words-views";

const SEAT: Partial<Record<Role, WVKey>> = { hr: "seatHr",
  gm: "seatGm" };

/**
 * Saved views of the builder: name the report, save it, open one,
 * share it with a seat (HR or General manager, never a person) and
 * remove it. Every action is dispatched, so the trail has a line, and
 * each has an Undo in its message.
 */
export function ViewsPanel(p: { def: ReportDef; dataset: BuilderDataset;
  onLoad: (def: ReportDef) => void }) {
  const { state, dispatch, data } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const w = useWV();
  const mc = useMakerChecker();
  const seatWord = (r: Role): string => w(SEAT[r] ?? "seatOther");
  const viewer = { role: state.role, grants: state.seatGrants,
    hideAmounts: state.hideAmounts };
  const list = visibleViews(state.rbuilder.views, viewer, mc.makerId);
  const [typed, setTyped] = useState<string | null>(null);
  const name = typed ?? viewName(p.def, p.dataset, lang);
  const owner = (v: SavedReport): boolean => {
    try { data.employee(v.by); return true; } catch { return false; }
  };
  const ownerOf = (v: SavedReport): string => {
    try { return data.employee(v.by).name[lang]; }
    catch { return seatWord(v.role); }
  };

  const save = (): void => {
    const nm = name.trim();
    if (nm === "") return;
    if (list.some((v) => v.name === nm && v.role === state.role)) {
      toast.show(w("already", { name: nm }));
      return;
    }
    const id = `rbv-${state.rbuilder.next}`;
    dispatch({ type: "rb-view-save", view: { name: nm, def: p.def,
      by: mc.makerId, role: state.role, on: mc.today, sharedWith: [] } });
    setTyped(null);
    toast.show(w("saved", { name: nm }), () =>
      dispatch({ type: "rb-view-remove", id }));
  };
  const remove = (v: SavedReport): void => {
    dispatch({ type: "rb-view-remove", id: v.id });
    toast.show(w("removed", { name: v.name }), () =>
      dispatch({ type: "rb-view-save", view: { name: v.name, def: v.def,
        by: v.by, role: v.role, on: v.on, sharedWith: v.sharedWith } }));
  };
  const share = (v: SavedReport, to: Role[]): void => {
    const before = v.sharedWith;
    dispatch({ type: "rb-view-share", id: v.id, sharedWith: to });
    const who = to.map(seatWord).join(", ");
    toast.show(to.length === 0 ? w("shareOff", { name: v.name })
      : w("shareOn", { name: v.name, who }), () =>
      dispatch({ type: "rb-view-share", id: v.id, sharedWith: before }));
  };
  const open = (v: SavedReport): void => {
    p.onLoad(v.def);
    toast.show(w("opened", { name: v.name }));
  };

  return (
    <Labelled label={w("title")}>
      <Card as="section" labelledBy="rb-views-title" container>
      <SectionHeader id="rb-views-title" level={2} title={w("title")} />
      <div className={s.saveRow}>
        <label className={s.field}>
          <span className={s.label}>{w("nameLabel")}</span>
          <input className={s.input} value={name}
            onChange={(e) => setTyped(e.target.value)} />
        </label>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={name.trim() === ""} onClick={save}>{w("save")}</button>
      </div>
      {list.length === 0 && <Empty compact title={w("none")} />}
      <ul className={s.list}>
        {list.map((v) => {
          const mine = v.role === state.role;
          return (
            <li key={v.id} className={s.item}>
              <div className={s.top}>
                {owner(v) && <Avatar id={v.by} name={ownerOf(v)} size={32} />}
                <strong>{v.name}</strong>
                <span className={s.muted}>
                  {mine ? w("mine") : w("sharedBy", { who: ownerOf(v) })}
                  {" · "}{w("owner", { who: ownerOf(v) })}
                </span>
              </div>
              <div className={s.actions}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => open(v)}>{w("open")}</button>
                {mine && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => remove(v)}>{w("remove")}</button>
                )}
              </div>
              {mine ? (
                <fieldset className={s.share}>
                  <legend className={s.label}>{w("share")}</legend>
                  {shareableRoles().filter((r) => r !== v.role).map((r) => (
                    <label key={r} className={s.check}>
                      <input type="checkbox"
                        checked={v.sharedWith.includes(r)}
                        onChange={(e) => share(v, cleanShare(v.role,
                          e.target.checked ? [...v.sharedWith, r]
                            : v.sharedWith.filter((x) => x !== r)))} />
                      {seatWord(r)}
                    </label>
                  ))}
                </fieldset>
              ) : (
                <p className={s.muted}>{w("onlyOwner")}</p>
              )}
            </li>
          );
        })}
      </ul>
    </Card></Labelled>
  );
}
