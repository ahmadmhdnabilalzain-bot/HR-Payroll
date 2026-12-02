import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { Card, SectionHeader } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { checkSteps, ruleLines } from "./describe";
import { addStep, moveStep, patchStep, removeStep, sameSteps }
  from "./draft";
import { Preview } from "./Preview";
import { StepCard } from "./StepCard";
import { RouteLog, SwitchPanel } from "./SwitchPanel";
import type { StepDef } from "./types";
import { useWorkflow } from "./useWorkflow";
import { WIRED, wiredType } from "./wired";
import w from "./workflow.module.css";

/**
 * One request type's route: the type picker, the custom switch, the
 * steps (add, remove, move up and down with buttons), a preview of who
 * signs off in which order for a sample request, the rule in plain
 * words, and the log of changes. The steps are a draft until saved;
 * the switch always uses the saved version.
 */
export function Builder(p: { type: string }) {
  const o = useWorkflow();
  const { say, lang } = o;
  const toast = useToast();
  const saved = o.state.wfChains[p.type];
  const [steps, setSteps] = useState<StepDef[]>(saved?.steps ?? []);
  const [error, setError] = useState<string | null>(null);
  const [explain, setExplain] = useState(false);
  const dirty = !sameSteps(steps, saved?.steps ?? []);
  const label = wiredType(p.type)!.label[lang];
  const edit = (next: StepDef[]): void => { setSteps(next); setError(null); };
  const save = (): void => {
    const bad = checkSteps(steps);
    if (bad !== null) { setError(say(bad.key, { n: bad.n })); return; }
    o.act({ type: "wf-save", requestType: p.type, steps, by: o.me,
      on: o.today });
    toast.show(say("saved", { v: (saved?.version ?? 0) + 1 }));
  };
  return (
    <div className={tp.page}>
      <PageHead title={label} lede={say("page.lede")}
        back={{ label: say("page.title"), href: hrefOf("workflow") }}
        actions={<button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setExplain(true)}>{say("explain.open")}</button>} />
      <label className={w.field}>
        <span>{say("type.label")}</span>
        <select value={p.type} onChange={(e) => {
          location.hash = hrefOf("workflow", e.target.value);
        }}>
          {WIRED.map((x) => (
            <option key={x.type} value={x.type}>{x.label[lang]}</option>))}
        </select>
      </label>
      <SwitchPanel type={p.type} dirty={dirty} />
      <Card as="section" labelledBy="wf-steps" pad="md" className={w.block}>
        <SectionHeader level={2} id="wf-steps" title={say("steps.title")} />
        {steps.length === 0 && <p className={w.quiet}>{say("steps.none")}</p>}
        <ol className={w.stepList}>
          {steps.map((s, i) => (
            <StepCard key={s.id} step={s} n={i + 1} last={i ===
              steps.length - 1}
            onChange={(patch) => edit(patchStep(steps, i, patch))}
            onMove={(by) => edit(moveStep(steps, i, by))}
            onRemove={() => edit(removeStep(steps, i))} />))}
        </ol>
        <div className={w.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => edit(addStep(steps))}>{say("btn.add")}</button>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!dirty} onClick={save}>{say("btn.save")}</button>
          {dirty && saved !== undefined && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => { edit(saved.steps); toast.show(
                say("discarded")); }}>{say("btn.discard")}</button>)}
        </div>
        {error !== null && <p className={w.error} role="alert">{error}</p>}
      </Card>
      <Preview type={p.type} steps={steps} />
      <RouteLog type={p.type} />
      <Drawer open={explain} onClose={() => setExplain(false)}
        title={say("explain.title")} lede={say("explain.lede")}>
        <p>{say("explain.how")}</p>
        <h3 className={w.sub}>{say("explain.rule")}</h3>
        {steps.length === 0 ? <p>{say("steps.none")}</p> : (
          <ul className={w.rule}>
            {ruleLines(steps, o.words).map((l) => <li key={l}>{l}</li>)}
          </ul>)}
      </Drawer>
    </div>
  );
}
