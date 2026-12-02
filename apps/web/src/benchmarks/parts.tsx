import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { amountsHidden } from "../ui/mask";
import b from "../ui/button.module.css";
import { Card, StatusChip } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Guide } from "../ui/templates";
import { parseSurvey } from "./csv";
import { SAMPLE_CSV } from "./sample";
import { useBenchmarks, type BmApi } from "./useBenchmarks";
import s from "./benchmarks.module.css";

export const href = (...rest: string[]): string =>
  hrefOf("benchmarks", ...rest);

/** The module's own page links. */
export function Tabs(p: { current: string }) {
  const { say } = useBenchmarks();
  const tabs = [["", "tab.bands"], ["people", "tab.people"],
    ["gaps", "tab.gaps"], ["import", "tab.import"]] as const;
  return (
    <nav aria-label={say("nav.label")}>
      <ul className={s.tabs}>
        {tabs.map(([id, key]) => (
          <li key={id}>
            <a className={s.tab} href={id === "" ? href() : href(id)}
              {...(p.current === id ? { "aria-current": "page" as const }
                : {})}>{say(key)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

/**
 * A ratio or a position, masked while amounts are hidden: either one
 * tells a reader where a person's pay sits, so it is hidden with the
 * amounts. The mask is the same dots as <Money/>.
 */
export function Fig(p: { text: string; strong?: boolean }) {
  const o = useBenchmarks();
  if (amountsHidden(o.state)) {
    return (
      <span dir="ltr">
        <span className="visually-hidden">{o.say("hidden")}</span>
        <span aria-hidden="true">{"•".repeat(4)}</span>
      </span>);
  }
  return <span dir="ltr" {...(p.strong === true
    ? { style: { fontWeight: 600 } } : {})}>{p.text}</span>;
}

/** Load the demo's sample file by one click. Labelled as not market
 * data, in the button's neighbour text and in the stored source. */
export function SampleButton(p: { o: BmApi; primary?: boolean }) {
  const { o } = p;
  const toast = useToast();
  if (!o.imports) return null;
  const load = (): void => {
    const r = parseSurvey(SAMPLE_CSV, { grades: o.grades,
      asOf: o.seed.asOf });
    if (r.errors.length > 0) return;
    o.act({ type: "bm-import", mode: "replace", bands: r.bands,
      sample: true, by: o.me, on: o.stamp() });
    toast.show(o.say("sample.done"));
  };
  return (
    <span className={s.row}>
      <button type="button" onClick={load}
        className={`${b.btn} ${p.primary === true ? b.primary
          : b.secondary}`}>{o.say("sample.load")}</button>
      <StatusChip tone="attention">{o.say("sample.label")}</StatusChip>
    </span>
  );
}

/** What every page says when no survey is imported: no figure. */
export function NoSurvey(p: { o: BmApi }) {
  const { o } = p;
  return (
    <Card container pad="none" className={s.block}>
      <Guide title={o.say("empty.title")} why={o.say("empty.body")}
        steps={[o.say("empty.s1"), o.say("empty.s2"), o.say("empty.s3")]}
        action={<span className={s.row}>
          {o.imports && <a className={`${b.btn} ${b.primary}`}
            href={href("import")}>{o.say("empty.import")}</a>}
          <SampleButton o={o} />
        </span>} />
    </Card>
  );
}

export function SampleNote(p: { o: BmApi }): ReactNode {
  return p.o.bm.sample ? (
    <Card informational pad="sm" variant="flat">
      <p className={s.note}>{p.o.say("sample.label")}.{" "}
        {p.o.say("sample.note")}</p>
    </Card>
  ) : null;
}
