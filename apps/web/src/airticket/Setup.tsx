import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { DEFAULT_DRAFT, draftOf, termsOf, type TermsDraft } from "./draft";
import { atBandsOf, atEnabled } from "./state";
import { TermsForm } from "./TermsForm";
import { useW } from "./words";
import s from "./airticket.module.css";

interface BandDraft { grade: string; terms: TermsDraft }

/** `#/airticket/setup`: always opens for HR and the General manager.
 * The switch, the company default by grade and one person's terms. */
export function Setup() {
  const w = useW();
  const { data, state } = useDemo();
  if (state.role !== "hr" && state.role !== "gm") {
    return (
      <div className={tp.page}>
        <PageHead title={w("setTitle")} />
        <p className={s.muted}>{w("outside")}</p>
      </div>
    );
  }
  return (
    <div className={tp.page}>
      <PageHead title={w("setTitle")} lede={w("setLede")} />
      <Company key={state.atSettings.length} />
      <Person key={`p${Object.keys(state.atEntitlements).length}`}
        people={data.people.people().filter((x) => x.leftOn === null)
          .map((x) => ({ id: x.id, name: x.name.en }))} />
    </div>
  );
}

function Company() {
  const w = useW();
  const toast = useToast();
  const { data, state, dispatch } = useDemo();
  const may = !state.readOnly;
  const [on, setOn] = useState(atEnabled(state));
  const [bands, setBands] = useState<BandDraft[]>(() =>
    atBandsOf(state).map((x) => ({ grade: String(x.minGrade),
      terms: draftOf(x.terms) })));
  const [err, setErr] = useState(false);
  const save = (): void => {
    const out = [];
    for (const x of bands) {
      const t = termsOf(x.terms);
      const g = /^\d{1,2}$/.test(x.grade.trim()) ? Number(x.grade) : null;
      if (t === null || g === null) { setErr(true); return; }
      out.push({ minGrade: g, terms: t });
    }
    dispatch({ type: "at-settings", by: personFor(data, state.role),
      on: data.people.asOf, enabled: on, bands: out });
    setErr(false);
    toast.show(w("saved", { n: state.atSettings.length + 1 }));
  };
  const last = state.atSettings.at(-1);
  const patch = (i: number, o: Partial<BandDraft>): void =>
    setBands(bands.map((x, j) => j === i ? { ...x, ...o } : x));
  return (
    <form className={s.stack} onSubmit={(e) => {
      e.preventDefault();
      save();
    }}>
      <Card as="section" pad="md" container>
        <label className={s.choice} data-on={on}>
          <span className={s.check}><input type="checkbox" checked={on}
            disabled={!may}
            onChange={(e) => setOn(e.target.checked)} />{" "}
          <strong>{w("enabled")}</strong></span>
          <span className={s.muted}>{w("enabledHelp")}</span>
        </label>
      </Card>
      <div className={s.stack}>
        <SectionHeader level={2} title={w("bands")} />
        <p className={s.muted}>{w("bandsLede")}</p>
        {bands.map((x, i) => (
          <Card key={i} as="section" pad="md" container>
            <fieldset className={s.fieldset}>
              <legend className={s.legend}>
                {w("band", { n: i + 1 })}</legend>
              <label className={s.field}>{w("fromGrade")}
                <input type="text" inputMode="numeric" value={x.grade}
                  disabled={!may}
                  onChange={(e) => patch(i, { grade: e.target.value })} />
              </label>
              <TermsForm prefix={`band${i}`} value={x.terms}
                disabled={!may}
                onChange={(v) => patch(i, { terms: v })} />
              {may && <button type="button"
                className={`${b.btn} ${b.secondary}`}
                onClick={() => setBands(bands.filter((_, j) => j !== i))}>
                {w("removeBand", { n: i + 1 })}</button>}
            </fieldset>
          </Card>))}
      </div>
      {may && <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => setBands([...bands, { grade: "1",
          terms: DEFAULT_DRAFT }])}>{w("addBand")}</button>}
      <p className={s.muted}>{w("policyNote")}</p>
      {err && <p role="alert" className={s.error}>{w("badTerms")}</p>}
      {may && <button type="submit" className={`${b.btn} ${b.primary}`}>
        {w("save")}</button>}
      <p className={s.muted}>{last === undefined ? w("noVersion")
        : w("version", { n: last.version, on: last.on })}</p>
    </form>
  );
}

function Person(p: { people: { id: string; name: string }[] }) {
  const w = useW();
  const toast = useToast();
  const { data, state, dispatch } = useDemo();
  const may = !state.readOnly;
  const [who, setWho] = useState(p.people[0]?.id ?? "");
  const own = state.atEntitlements[who]?.at(-1);
  const [draft, setDraft] = useState<TermsDraft>(own === undefined
    ? DEFAULT_DRAFT : draftOf(own.terms));
  const [start, setStart] = useState(own?.start ??
    data.people.person(who)?.joinedOn ?? "");
  const [err, setErr] = useState(false);
  const pick = (id: string): void => {
    const o = state.atEntitlements[id]?.at(-1);
    setWho(id);
    setDraft(o === undefined ? DEFAULT_DRAFT : draftOf(o.terms));
    setStart(o?.start ?? data.people.person(id)?.joinedOn ?? "");
  };
  const save = (): void => {
    const t = termsOf(draft);
    if (t === null || start === "" || who === "") { setErr(true); return; }
    dispatch({ type: "at-entitle", employeeId: who,
      by: personFor(data, state.role), on: data.people.asOf, start,
      terms: t });
    setErr(false);
    toast.show(w("savedPerson", { name: data.people.person(who)?.name.en
      ?? who, n: (state.atEntitlements[who]?.length ?? 0) + 1 }));
  };
  return (
    <Card as="section" pad="md" container>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        save();
      }}>
        <SectionHeader level={2} title={w("personSet")} />
        <p className={s.muted}>{w("personSetLede")}</p>
        <label className={s.field}>{w("person")}
          <select value={who} onChange={(e) => pick(e.target.value)}>
            {p.people.map((x) => <option key={x.id} value={x.id}>
              {x.name}</option>)}
          </select></label>
        <label className={s.field}>{w("start")}
          <input type="date" value={start} disabled={!may}
            onChange={(e) => setStart(e.target.value)} /></label>
        <TermsForm prefix="person" value={draft} disabled={!may}
          onChange={setDraft} />
        {err && <p role="alert" className={s.error}>{w("badTerms")}</p>}
        {may && <button type="submit" className={`${b.btn} ${b.primary}`}>
          {w("savePerson")}</button>}
      </form>
    </Card>
  );
}
