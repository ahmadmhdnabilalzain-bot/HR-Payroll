import { useState } from "react";
import b from "../ui/button.module.css";
import { whoText } from "./describe";
import type { StepDef, Who } from "./types";
import { useWorkflow } from "./useWorkflow";
import { WhoPick } from "./WhoPick";
import w from "./workflow.module.css";

const same = (a: Who, c: Who): boolean => a.kind === c.kind && a.id === c.id;

/** Who is told when this step is signed off: a list with a remove
 * button per entry, and a picker with an Add button. */
export function NotifyList(p: { step: StepDef; base: string;
  onChange(patch: Partial<StepDef>): void }) {
  const o = useWorkflow();
  const { say } = o;
  const [pick, setPick] = useState<Who>({ kind: "role", id: "" });
  const list = p.step.notify;
  return (
    <fieldset className={w.fieldset}>
      <legend>{say("step.notify")}</legend>
      {list.length === 0 ? <p className={w.quiet}>{say("notify.none")}</p> : (
        <ul className={w.chips}>
          {list.map((x) => {
            const name = whoText(x, o.words);
            return (
              <li key={`${x.kind}:${x.id}`} className={w.chip}>
                <span>{name}</span>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  aria-label={say("notify.remove", { name })}
                  onClick={() => p.onChange({ notify: list.filter((y) =>
                    !same(x, y)) })}>×</button>
              </li>);
          })}
        </ul>)}
      <WhoPick value={pick} idBase={`${p.base}-tell`}
        label={say("notify.pick")} onChange={setPick} />
      <button type="button" className={`${b.btn} ${b.secondary}`}
        disabled={pick.id === "" || list.some((y) => same(y, pick))}
        onClick={() => {
          p.onChange({ notify: [...list, pick] });
          setPick({ kind: pick.kind, id: "" });
        }}>{say("notify.add")}</button>
    </fieldset>
  );
}
