import { Icon } from "./Icon";
import s from "./Spine.module.css";

export type SpineState = "done" | "now" | "next" | "later";

export interface SpineStep {
  id: string;
  label: string;
  /** The state said in a word, so colour never carries it alone. */
  word: string;
  state: SpineState;
  href?: string | undefined;
}

/**
 * The pay-run spine (LEDGER 24cq): the run's steps on one line, a
 * marker per step, the step's name and a word under it ("Done", "You
 * are here", "Next", "Later"). Done is a solid ink line and a tick;
 * the current step is a ringed dot with a dashed line after it; the
 * rest are hollow on a grey line. Logical properties, so it mirrors.
 */
export function Spine(p: { steps: SpineStep[]; label: string }) {
  return (
    <ol className={s.spine} aria-label={p.label}>
      {p.steps.map((x) => (
        <li key={x.id} className={s.step} data-state={x.state}
          aria-current={x.state === "now" ? "step" : undefined}>
          {x.href !== undefined ? (
            <a className={s.link} href={x.href}>
              <Body step={x} />
            </a>
          ) : (
            <div className={s.link}><Body step={x} /></div>
          )}
        </li>
      ))}
    </ol>
  );
}

function Body(p: { step: SpineStep }) {
  return (
    <>
      <span className={s.mark} aria-hidden="true">
        {p.step.state === "done" && <Icon name="check" size={12} />}
        {p.step.state === "now" && <span className={s.core} />}
      </span>
      <span className={s.label}>{p.step.label}</span>
      <span className={s.word}>{p.step.word}</span>
    </>
  );
}
