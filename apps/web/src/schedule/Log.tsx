import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import { formatNumber } from "../i18n/format";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { RunTable } from "./RunTable";
import { useFmt } from "./bits";
import { logFor } from "./derive";
import { runsExplain } from "./explain";
import { useSched } from "./useSched";
import s from "./schedule.module.css";

/** `#/schedule/log`: every run the viewer may see, newest first. */
export function Log() {
  const { data, state, say } = useSched();
  const f = useFmt();
  const runs = logFor(data, state);
  return (
    <div className={tp.page}>
      <PageHead title={say("log.title")} lede={say("log.lede")}
        crumbs={[{ label: say("detail.back"), href: hrefOf("schedule") }]}
        actions={<a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("schedule")}>{say("detail.back")}</a>} />
      <p className={s.card}>
        <span className={s.note}>{say("log.figure")}</span>
        <strong className={s.fig}>
          <Explainable explanation={runsExplain(f.lang, "all", null, runs,
            say("ex.scope"))}>{formatNumber(runs.length, f.lang)}</Explainable>
        </strong>
      </p>
      <RunTable runs={runs} />
    </div>
  );
}
