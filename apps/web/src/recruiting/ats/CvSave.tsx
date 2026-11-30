import { useState } from "react";
import { fils } from "@payroll/engine";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { EDU_LEVELS, type CvRead, type EduLevel } from "../cv/types";
import { NATIONALITIES } from "../panels/AddCandidate";
import type { ReqView } from "../reqs";
import { useRec } from "../useRec";
import s from "../recruiting.module.css";
import { saveOps, saveProblem, type SaveForm } from "./save";
import { useSay, type AtsKey } from "./words";

const SOURCES: readonly [string, AtsKey][] = [
  ["Job portal", "src.portal"], ["Agency", "src.agency"],
  ["Walk-in", "src.walkin"], ["Internal", "src.internal"],
  ["Former staff", "src.former"]];

const formOf = (read: CvRead): SaveForm => ({ name: read.name.value,
  email: read.email.value, phone: read.phone.value,
  years: String(read.years.value), skills: [...read.skills.value],
  education: read.education.value, ask: "", source: "Job portal",
  nationality: "OT" });

/**
 * Save what the CV reader read as a candidate on the requisition. The
 * fields start from the rules' result; a person corrects them. Two
 * log entries under one undo: the candidate, then the CV fields.
 */
export function CvSave(p: { read: CvRead; req: ReqView;
  skills: readonly string[] }) {
  const rec = useRec();
  const say = useSay();
  const { t } = useLocale();
  const [f, setF] = useState<SaveForm>(() => formOf(p.read));
  const [made, setMade] = useState<string | null>(null);
  const office = rec.role === "hr" || rec.role === "gm";
  if (!office) return <p className={s.quiet}>{say("save.office")}</p>;
  const bad = saveProblem(f);
  const set = (k: keyof SaveForm, v: string | string[]): void =>
    setF({ ...f, [k]: v });
  const save = (): void => {
    if (bad) return;
    const first = rec.many(saveOps(f, p.req.key, rec.nextSeq,
      fils(BigInt(Math.round(Number(f.ask) * 100)))),
    say("save.done", { name: f.name.trim(), title: p.req.title }));
    setMade(`rcand-${first}`);
  };
  const toggle = (k: string): void => set("skills", f.skills.includes(k)
    ? f.skills.filter((x) => x !== k) : p.skills.filter((x) =>
      x === k || f.skills.includes(x)));
  return (
    <form className={s.group} aria-labelledby="cvs-h" onSubmit={(e) => {
      e.preventDefault(); save(); }}>
      <h2 id="cvs-h" className={s.h3}>{say("save.title")}</h2>
      <p className={s.quiet}>{say("save.lede")}</p>
      <div className={s.grid2}>
        <Text label={say("save.name")} v={f.name} on={(v) => set("name", v)}
          />
        <Text label={say("save.email")} v={f.email}
          on={(v) => set("email", v)} />
        <Text label={say("save.phone")} v={f.phone}
          on={(v) => set("phone", v)} />
        <Text label={say("save.years")} v={f.years} num
          on={(v) => set("years", v.replace(/\D/g, ""))} />
        <label className={s.field}>{say("save.education")}
          <select value={f.education} onChange={(e) =>
            set("education", e.target.value as EduLevel)}>
            {EDU_LEVELS.map((x) => <option key={x} value={x}>
              {say(`edu.${x}`)}</option>)}
          </select></label>
        <Text label={say("save.ask")} v={f.ask} num
          on={(v) => set("ask", v.replace(/[^\d.]/g, ""))} />
        <label className={s.field}>{say("save.source")}
          <select value={f.source} onChange={(e) =>
            set("source", e.target.value)}>
            {SOURCES.map(([v, k]) => <option key={v} value={v}>
              {say(k)}</option>)}
          </select></label>
        <label className={s.field}>{say("save.nat")}
          <select value={f.nationality} onChange={(e) =>
            set("nationality", e.target.value)}>
            {NATIONALITIES.map(([c, n]) => <option key={c} value={c}>
              {t(n)}</option>)}
          </select></label>
      </div>
      <fieldset className={s.skills}>
        <legend>{say("save.skills")}</legend>
        <div className={s.row}>
          {p.skills.map((k) => (
            <label key={k} className={s.tick}><input type="checkbox"
              checked={f.skills.includes(k)} onChange={() => toggle(k)} />
              {" "}{k}</label>
          ))}
        </div>
      </fieldset>
      {bad && <p className={s.quiet} role="status">{say("save.bad")}</p>}
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={bad}>{say("save.go")}</button>
        {made !== null && <a href={itemHref("rec-candidate", made)}>
          {say("save.open")}</a>}
      </div>
    </form>
  );
}

function Text(p: { label: string; v: string; on(v: string): void;
  num?: boolean }) {
  return (
    <label className={s.field}>{p.label}
      <input value={p.v} dir="auto" autoComplete="off"
        inputMode={p.num === true ? "decimal" : undefined}
        onChange={(e) => p.on(e.target.value)} /></label>
  );
}
