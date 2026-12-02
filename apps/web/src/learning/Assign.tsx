import { useState } from "react";
import { addDays } from "./dates";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { canAssignAny, canAssignCompany } from "./access";
import { useLearnDo } from "./actions";
import { lhref, LearnNav, Refusal } from "./bits";
import { checkAssign } from "./check";
import { NotOpen } from "./NotOpen";
import { useLearning } from "./store";
import { leads, newPairs, targetsOf } from "./targets";
import type { Scope } from "./types";
import { Card } from "../ui/kit";
import s from "./learning.module.css";

/**
 * `#/learning/assign[/<course>]` and `#/learning/assign/path/<path>`:
 * assign a course or a whole path to one person, to a team or to the
 * whole company. HR and the General manager may reach everyone; a
 * manager reaches only their own team. The form says how many new
 * assignments it will make before it does, and why it refuses when it
 * does.
 */
export function Assign(p: { kind?: string | undefined;
  id?: string | undefined }) {
  const { t, lang } = useLocale();
  const { view, viewer, ids } = useLearning();
  const act = useLearnDo();
  const from = p.kind === "path" ? `p:${p.id ?? ""}`
    : `c:${p.kind ?? view.courses[0]?.id ?? ""}`;
  const [what, setWhat] = useState(from);
  const [scope, setScope] = useState<Scope>(viewer.role === "manager"
    ? "team" : "person");
  const [person, setPerson] = useState("");
  const [lead, setLead] = useState(viewer.role === "manager" ? viewer.me
    : leads(view, lang)[0]?.id ?? "");
  const [due, setDue] = useState(addDays(view.asOf, 30));
  const [problem, setProblem] = useState<ReturnType<typeof checkAssign>>(
    null);
  if (!canAssignAny(viewer)) return <NotOpen />;
  const isPath = what.startsWith("p:");
  const path = isPath ? view.path(what.slice(2)) : undefined;
  const courseIds = path !== undefined ? [...path.courseIds]
    : isPath ? [] : [what.slice(2)];
  const people = targetsOf(view, scope, person, lead);
  const fresh = newPairs(view, courseIds, people);
  const go = (): void => {
    const input = { courseIds, personIds: people, scope, dueOn: due };
    const bad = checkAssign(viewer, view, input);
    setProblem(bad);
    if (bad !== null) return;
    act({ kind: "assign", ...input, pathId: path?.id ?? null },
      "learning.toastAssigned", { n: fresh });
    location.hash = lhref();
  };
  const pickable = view.people.filter((x) => ids.has(x.id));
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="la-h">
      <PageHead id="la-h" title={t("learning.assignTitle")}
        lede={t("learning.assignLede")}
        back={{ label: t("learning.title"), href: lhref() }} />
      <LearnNav />
      <Card variant="flat" pad="md">
      <form className={s.form} onSubmit={(e) => { e.preventDefault(); go(); }}>
        <div className={s.field}>
          <label className={s.label} htmlFor="as-what">
            {t("learning.assignWhat")}</label>
          <select id="as-what" className={s.input} value={what}
            onChange={(e) => setWhat(e.target.value)}>
            <optgroup label={t("learning.groupCourses")}>
              {view.courses.map((c) => <option key={c.id}
                value={`c:${c.id}`}>{c.title[lang]}</option>)}
            </optgroup>
            <optgroup label={t("learning.groupPaths")}>
              {view.paths.map((x) => <option key={x.id}
                value={`p:${x.id}`}>{x.title[lang]}</option>)}
            </optgroup>
          </select>
        </div>
        <fieldset className={s.checks}>
          <legend className={s.label}>{t("learning.assignWho")}</legend>
          {(["person", "team", "company"] as const).filter((x) =>
            x !== "company" || canAssignCompany(viewer)).map((x) => (
            <label key={x} className={s.pick}>
              <input type="radio" name="scope" checked={scope === x}
                onChange={() => setScope(x)} />
              {t(`learning.scope_${x}`)}</label>))}
        </fieldset>
        {scope === "person" && (
          <div className={s.field}>
            <label className={s.label} htmlFor="as-person">
              {t("learning.pickPerson")}</label>
            <select id="as-person" className={s.input} value={person}
              onChange={(e) => setPerson(e.target.value)}>
              <option value="">{t("learning.choose")}</option>
              {pickable.map((x) => <option key={x.id} value={x.id}>
                {x.name[lang]}</option>)}
            </select>
          </div>)}
        {scope === "team" && viewer.role !== "manager" && (
          <div className={s.field}>
            <label className={s.label} htmlFor="as-lead">
              {t("learning.pickTeam")}</label>
            <select id="as-lead" className={s.input} value={lead}
              onChange={(e) => setLead(e.target.value)}>
              {leads(view, lang).map((x) => <option key={x.id}
                value={x.id}>{t("learning.teamOf", { name: x.name })}
              </option>)}
            </select>
          </div>)}
        <div className={s.field}>
          <label className={s.label} htmlFor="as-due">
            {t("learning.dueDay")}</label>
          <input id="as-due" type="date" className={s.input} value={due}
            min={view.asOf} onChange={(e) => setDue(e.target.value)} />
        </div>
        <p className={s.note} data-testid="assign-preview">
          {t("learning.assignPreview", { n: fresh, people: people.length,
            courses: courseIds.length })}</p>
        <Refusal problem={problem} />
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {t("learning.assignDo")}</button>
        </div>
      </form>
      </Card>
      <PageFoot />
    </section>
  );
}
