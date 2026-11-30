import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { buttonClass } from "../../ui/Button";
import { Empty } from "../../ui/templates";
import { SAMPLE_ROWS, type SampleKind } from "./sample";
import { useWords } from "./words";
import s from "./flow.module.css";

/** Is this screen showing sample rows, and the two reversible acts. */
export function useSample(kind: SampleKind) {
  const { data, state, dispatch } = useDemo();
  const by = personFor(data, state.role);
  const on = data.people.asOf;
  return {
    loaded: state.uxflow.sample.includes(kind),
    may: !state.readOnly,
    load: (): void => dispatch({ type: "flow-sample-load", kind, by, on }),
    remove: (): void => dispatch({ type: "flow-sample-remove", kind, by,
      on }),
  };
}

/** The sample rows, each tagged "Sample", under a banner with the one
 * action that removes them. */
export function SampleRows(p: { kind: SampleKind }) {
  const say = useWords();
  const sm = useSample(p.kind);
  return (
    <div data-testid="sample-rows" data-kind={p.kind}>
      <div className={s["sampleBar"]} role="status">
        <span>{say("sample.banner")}</span>
        <button type="button" className={buttonClass("secondary")}
          onClick={sm.remove}>{say("sample.remove")}</button>
      </div>
      <ul className={s["sampleList"]} aria-label={say("sample.tag")}>
        {SAMPLE_ROWS[p.kind].map(([title, body]) => (
          <li key={title} className={s["sampleRow"]}>
            <span className={s["tag"]}>{say("sample.tag")}</span>
            <strong>{say(title)}</strong>
            <span className={s["muted"]}>{say(body)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * An empty screen that can be filled with sample rows: the designed
 * Empty with "Load sample data", or, once loaded, the labelled sample
 * rows with "Remove sample data". Nothing is written to any record.
 */
export function SampleEmpty(p: { kind: SampleKind; title: string;
  why?: string; compact?: boolean }) {
  const say = useWords();
  const sm = useSample(p.kind);
  if (sm.loaded) return <SampleRows kind={p.kind} />;
  return (
    <Empty title={p.title} why={p.why ?? say("sample.why")}
      {...(p.compact === true ? { compact: true } : {})}
      {...(sm.may ? { sampleImport: { label: say("sample.load"),
        onLoad: sm.load } } : {})} />
  );
}
