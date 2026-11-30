import type { Checklist, Condition } from "../demo/data/fleet-types";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import b from "../ui/button.module.css";
import t from "../ui/templates/templates.module.css";
import s from "../asks/asks.module.css";

/** A fresh checklist: nothing marked, a full tank, two keys. */
export const blankSheet = (): Checklist => ({ condition: "good",
  note: "", photos: [], fuelQuarters: 4, keys: 2, accessories: [] });

const PHOTOS = ["front.jpg", "rear.jpg", "left.jpg", "right.jpg",
  "dash.jpg"];

const QUARTERS: MessageKey[] = ["swFleetIt.clFuelEmpty",
  "swFleetIt.clFuelQuarter", "swFleetIt.clFuelHalf",
  "swFleetIt.clFuelThreeQuarters", "swFleetIt.clFuelFull"];

/**
 * The handover or return checklist: condition, photos (placeholders,
 * names only, no file is stored), fuel, keys, accessories. A car that
 * comes back with damage needs a note.
 */
export function ChecklistForm(p: { value: Checklist;
  onChange(c: Checklist): void; title: string }) {
  const { data } = useDemo();
  const { t: tr } = useLocale();
  const c = p.value;
  const set = (x: Partial<Checklist>): void => p.onChange({ ...c, ...x });
  const toggle = (name: string): void => set({ accessories:
    c.accessories.includes(name) ? c.accessories.filter((a) => a !== name)
      : [...c.accessories, name] });
  const photo = (): void => {
    const next = PHOTOS.find((x) => !c.photos.includes(x));
    if (next !== undefined) set({ photos: [...c.photos, next] });
  };
  return (
    <fieldset className={s.form}>
      <legend className={s.sectionTitle}>{p.title}</legend>
      <label className={t.field}>{tr("swFleetIt.clCondition")}
        <select value={c.condition} onChange={(e) => set({ condition:
          e.target.value as Condition })}>
          {(Object.keys(data.fleet.conditionText) as Condition[]).map(
            (k) => <option key={k} value={k}>
              {data.fleet.conditionText[k]}</option>)}
        </select></label>
      <label className={t.field}>{tr("swFleetIt.clNote")}{c.condition ===
        "good" ? tr("swFleetIt.clOptional") : ""}
        <textarea rows={2} value={c.note} onChange={(e) =>
          set({ note: e.target.value })} /></label>
      <label className={t.field}>{tr("swFleetIt.clFuel")}
        <select value={c.fuelQuarters} onChange={(e) => set({
          fuelQuarters: Number(e.target.value) })}>
          {QUARTERS.map((q, i) => <option key={q} value={i}>{tr(q)}</option>)}
        </select></label>
      <label className={t.field}>{tr("swFleetIt.clKeysHanded")}
        <select value={c.keys} onChange={(e) => set({
          keys: Number(e.target.value) })}>
          {[0, 1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}
        </select></label>
      <div className={s.chips} role="group"
        aria-label={tr("swFleetIt.clAccessories")}>
        {data.fleet.accessories.map((a) => (
          <label key={a} className={s.check}>
            <input type="checkbox" checked={c.accessories.includes(a)}
              onChange={() => toggle(a)} />{a}</label>))}
      </div>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={photo} disabled={c.photos.length >= PHOTOS.length}>
          {tr("swFleetIt.clAddPhoto")}</button>
        <span className={s.muted}>{c.photos.length === 0 ?
          tr("swFleetIt.clNoPhotos") : c.photos.join(", ")}</span>
      </div>
    </fieldset>
  );
}

/** A saved checklist, read only. */
export function ChecklistView(p: { c: Checklist; title: string }) {
  const { data } = useDemo();
  const { t: tr } = useLocale();
  const c = p.c;
  return (
    <div className={s.form}>
      <h3 className={s.sectionTitle}>{p.title}</h3>
      <dl className={s.facts}>
        <div className={s.factRow}><dt>{tr("swFleetIt.clCondition")}</dt>
          <dd>{data.fleet.conditionText[c.condition]}{c.note === "" ? ""
            : `: ${c.note}`}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.clFuel")}</dt>
          <dd>{tr(QUARTERS[c.fuelQuarters]!)}</dd></div>
        <div className={s.factRow}>
          <dt>{tr("swFleetIt.clKeys")}</dt><dd>{c.keys}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.clAccessories")}</dt>
          <dd>{c.accessories.length === 0 ? tr("swFleetIt.clNone")
            : c.accessories.join(", ")}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.clPhotos")}</dt>
          <dd>{c.photos.length === 0 ? tr("swFleetIt.clNone")
            : c.photos.join(", ")}</dd>
        </div>
      </dl>
    </div>
  );
}
