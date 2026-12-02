import { useState } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit";
import { PageFoot, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import css from "./competency.module.css";
import { Outside } from "../../shell/Outside";
import { familiesOf } from "./families";
import { type CompetencyAction, type CompetencyInput,
  type CompetencyLevel, type Level, LEVELS, refusal } from "./state";
import { fill, pick, REFUSAL, W } from "./words";
import { useCompState, useMeId } from "./use";
import type { Competency } from "./state";

/** The editor's text. Lines in the two languages must match in number,
 * one behaviour per line. Ratings and grades are typed as numbers. */
interface Draft {
  nameEn: string; nameAr: string; descEn: string; descAr: string;
  levels: { labelEn: string; labelAr: string; behavEn: string;
    behavAr: string }[];
  rules: { from: string; to: string; level: string; family: string }[];
}

const EMPTY_LEVEL = { labelEn: "", labelAr: "", behavEn: "", behavAr: "" };

function draftOf(c: Competency | undefined): Draft {
  if (c === undefined) return { nameEn: "", nameAr: "", descEn: "",
    descAr: "", levels: LEVELS.map(() => ({ ...EMPTY_LEVEL })), rules: [] };
  return { nameEn: c.name.en, nameAr: c.name.ar, descEn: c.description.en,
    descAr: c.description.ar,
    levels: c.levels.map((l) => ({ labelEn: l.label.en,
      labelAr: l.label.ar,
      behavEn: l.behaviours.map((b) => b.en).join("\n"),
      behavAr: l.behaviours.map((b) => b.ar).join("\n") })),
    rules: c.expected.map((r) => ({ from: String(r.gradeFrom),
      to: String(r.gradeTo), level: String(r.level),
      family: r.familyId ?? "" })) };
}

const lines = (text: string): string[] => text.split("\n")
  .map((x) => x.trim()).filter((x) => x !== "");

/** The saved shape, or null when the two languages' lines do not match. */
function inputOf(d: Draft, id: string | null): CompetencyInput | null {
  const levels: CompetencyLevel[] = [];
  for (const [i, l] of d.levels.entries()) {
    const en = lines(l.behavEn);
    const ar = lines(l.behavAr);
    if (en.length !== ar.length) return null;
    levels.push({ level: (i + 1) as Level,
      label: { en: l.labelEn.trim(), ar: l.labelAr.trim() },
      behaviours: en.map((b, k) => ({ en: b, ar: ar[k] ?? "" })) });
  }
  return { id,
    name: { en: d.nameEn.trim(), ar: d.nameAr.trim() },
    description: { en: d.descEn.trim(), ar: d.descAr.trim() },
    levels,
    expected: d.rules.map((r) => ({ gradeFrom: Number(r.from),
      gradeTo: Number(r.to), level: Number(r.level) as Level,
      familyId: r.family === "" ? null : r.family })) };
}

/** Create (id null) or change a competency. HR and the General manager
 * only; the refusal names what is wrong, the same as the reducer does. */
export function Editor(p: { id: string | null }) {
  const { state, data, dispatch } = useDemo();
  const { lang } = useLocale();
  const cs = useCompState();
  const me = useMeId();
  const current = p.id === null ? undefined
    : cs.perfCompetencies.find((x) => x.id === p.id);
  const [d, setD] = useState<Draft>(() => draftOf(current));
  const [msg, setMsg] = useState<string | null>(null);
  const hrGm = state.role === "hr" || state.role === "gm";
  if (!hrGm) return <Outside />;
  if (p.id !== null && current === undefined) return <Outside missing />;
  const families = familiesOf(data.grades.roles());
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) =>
    setD({ ...d, [k]: v });
  const setLevel = (i: number, k: keyof Draft["levels"][number],
    v: string) => set("levels", d.levels.map((l, j) => j === i
      ? { ...l, [k]: v } : l));
  const setRule = (i: number, k: keyof Draft["rules"][number], v: string) =>
    set("rules", d.rules.map((r, j) => j === i ? { ...r, [k]: v } : r));
  const save = () => {
    const input = inputOf(d, p.id);
    if (input === null) { setMsg("fields"); return; }
    const action: CompetencyAction = { type: "comp-save", competency: input,
      by: me, role: state.role, at: data.people.asOf };
    const why = refusal(cs, action);
    if (why !== null) { setMsg(why); return; }
    dispatch(action);
    location.hash = "#/perf-competency";
  };
  const remove = () => {
    if (p.id === null) return;
    const action: CompetencyAction = { type: "comp-remove", id: p.id,
      by: me, role: state.role, at: data.people.asOf };
    const why = refusal(cs, action);
    if (why !== null) { setMsg(why); return; }
    dispatch(action);
    location.hash = "#/perf-competency";
  };
  const reason = (r: string) => pick(REFUSAL[r] ?? W.refuse, lang);
  return (
    <div className={t.page}>
      <PageHead title={p.id === null ? pick(W.add, lang)
        : pick(W.edit, lang)} back={{ label: pick(W.title, lang),
        href: p.id === null ? "#/perf-competency"
          : `#/perf-competency/${p.id}` }} />
      <form className={css.form} onSubmit={(e) => { e.preventDefault();
        save(); }} aria-label={pick(W.edit, lang)}>
        <Card variant="flat" container>
          <div className={css.fields}>
            <Text id="nameEn" label={pick(W.nameEn, lang)} v={d.nameEn}
              on={(v) => set("nameEn", v)} />
            <Text id="nameAr" label={pick(W.nameAr, lang)} v={d.nameAr}
              on={(v) => set("nameAr", v)} />
            <Text id="descEn" label={pick(W.descEn, lang)} v={d.descEn}
              on={(v) => set("descEn", v)} multi />
            <Text id="descAr" label={pick(W.descAr, lang)} v={d.descAr}
              on={(v) => set("descAr", v)} multi />
          </div>
        </Card>
        {d.levels.map((l, i) => (
          <Card key={i} variant="flat" container>
            <fieldset className={css.block}>
              <legend className={css.legend}>
                {fill(W.level, lang, { n: i + 1 })}</legend>
              <Text id={`lEn${i}`} label={fill(W.labelEn, lang,
                { n: i + 1 })} v={l.labelEn}
                on={(v) => setLevel(i, "labelEn", v)} />
              <Text id={`lAr${i}`} label={fill(W.labelAr, lang,
                { n: i + 1 })} v={l.labelAr}
                on={(v) => setLevel(i, "labelAr", v)} />
              <Text id={`bEn${i}`} multi label={fill(W.behavEn, lang,
                { n: i + 1 })} v={l.behavEn}
                on={(v) => setLevel(i, "behavEn", v)} />
              <Text id={`bAr${i}`} multi label={fill(W.behavAr, lang,
                { n: i + 1 })} v={l.behavAr}
                on={(v) => setLevel(i, "behavAr", v)} />
            </fieldset>
          </Card>))}
        <Card variant="flat" container>
          <fieldset className={css.block}>
            <legend className={css.legend}>{pick(W.expected, lang)}</legend>
            {d.rules.map((r, i) => (
              <div key={i} className={css.tools}>
                <Text id={`from${i}`} label={pick(W.from, lang)} v={r.from}
                  on={(v) => setRule(i, "from", v)} />
                <Text id={`to${i}`} label={pick(W.to, lang)} v={r.to}
                  on={(v) => setRule(i, "to", v)} />
                <label className={css.field}>{pick(W.levelOf, lang)}
                  <select value={r.level} onChange={(e) => setRule(i,
                    "level", e.target.value)}>
                    {LEVELS.map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </label>
                <label className={css.field}>{pick(W.family, lang)}
                  <select value={r.family} onChange={(e) => setRule(i,
                    "family", e.target.value)}>
                    <option value="">{pick(W.anyFamily, lang)}</option>
                    {families.map((f) => <option key={f.id} value={f.id}>
                      {f.name}</option>)}
                  </select>
                </label>
                <Button type="button" variant="quiet" onClick={() => set(
                  "rules", d.rules.filter((_, j) => j !== i))}>
                  {pick(W.removeRule, lang)}</Button>
              </div>))}
            <div><Button type="button" variant="secondary"
              onClick={() => set("rules", [...d.rules,
                { from: "1", to: "1", level: "1", family: "" }])}>
              {pick(W.addRule, lang)}</Button></div>
          </fieldset>
        </Card>
        {msg !== null && <p className={css.note} role="status">
          {reason(msg)}</p>}
        <div className={css.tools}>
          <Button type="submit" variant="primary">{pick(W.save, lang)}
          </Button>
          {p.id !== null && <Button type="button" variant="danger"
            onClick={remove}>
            {pick(W.remove, lang)}</Button>}
        </div>
      </form>
      <PageFoot />
    </div>
  );
}

function Text(p: { id: string; label: string; v: string;
  on(v: string): void; multi?: boolean }) {
  return (
    <label className={css.field}>{p.label}
      {p.multi === true ? <textarea id={p.id} value={p.v} rows={3}
        onChange={(e) => p.on(e.target.value)} />
        : <input id={p.id} value={p.v}
          onChange={(e) => p.on(e.target.value)} />}
    </label>
  );
}
