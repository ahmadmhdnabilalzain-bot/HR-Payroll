import { fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import { ExplainLink } from "../components/explain";
import { runApprovalId } from "../demo/derive";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate, formatMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { SectionHeader, StatTile } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { mayChange } from "./access";
import { runExplain } from "./explain";
import { runAccrual } from "./ledger";
import { GA_METHODS, type GaMethod } from "./model";
import { useWords } from "./words";
import s from "./gratacc.module.css";

/**
 * The client's setting for posting the gratuity accrual, and what this
 * month's signed-off run posts (or would post) with it. OFF until the
 * General manager turns it on; HR reads it. Each change is audited.
 */
export function PostingPanel() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const toast = useToast();
  const g = state.gratAcc;
  const gm = mayChange(state);
  const [on, setOn] = useState(g.posting);
  const [method, setMethod] = useState<GaMethod>(g.method);
  const run = runApprovalId(data);
  const signed = run !== null && state.decided[run] === "approve";
  const a = useMemo(() => runAccrual(data, state, signed),
    [data, state, signed]);
  const day = (iso: string): string => formatDate(iso, lang);
  const name = (ref: string): string => data.employee(ref).name[lang];
  const last = g.log.at(-1);
  const same = on === g.posting && method === g.method;
  return (
    <section aria-labelledby="ga-post" className={s.post}>
      <SectionHeader id="ga-post" level={2} title={say("post.title")} />
      <p className={s.muted}>{say(g.posting ? "post.on" : "post.off")}</p>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        if (!gm || same) return;
        dispatch({ type: "ga-setting", setting: { posting: on, method },
          by: meOf(data, state), on: stampNow(data) });
        toast.show(say("post.saved"));
      }}>
        <label className={s.field}>
          <span><input type="checkbox" checked={on} disabled={!gm}
            onChange={(e) => setOn(e.target.checked)} />{" "}
          {say("post.toggle")}</span></label>
        <label className={s.field}>{say("post.method")}
          <select value={method} disabled={!gm}
            onChange={(e) => setMethod(e.target.value as GaMethod)}>
            {GA_METHODS.map((m) => <option key={m} value={m}>
              {say(`post.${m}`)}</option>)}
          </select></label>
        <p className={s.muted}>{say(`post.methodText.${method}`)}</p>
        {gm ? (
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={same}>{say("post.save")}</button>
          </div>) : <p className={s.muted}>{say("post.gmOnly")}</p>}
        {last !== undefined && <p className={s.muted}>{say("post.log",
          { name: name(last.by), date: day(last.on.slice(0, 10)) })}</p>}
      </form>
      <SectionHeader level={3} title={say("post.run", { month: formatMonth(
        a?.period ?? "2026-10", lang) })} />
      {a === null ? <p className={s.muted}>{say("post.unsigned")}</p> : (
        <>
          <div className={s.tiles}>
            <StatTile flat label={say("post.up")}
              value={<Money value={fils(a.up)} size="md" tween={false} />} />
            <StatTile flat label={say("post.down")}
              value={<Money value={fils(a.down)} size="md"
                tween={false} />} />
          </div>
          <p className={s.muted}>
            <ExplainLink explanation={runExplain(a, day, name, say)}>
              {say("post.explain")}</ExplainLink></p>
          <p className={s.muted}>{a.journal === null ? say("post.nothing")
            : !g.posting ? say("post.notPosted") : (
              <a href={hrefOf("ledger", "journals", `auto:${a.key}`)}>
                {say("post.journal")}</a>)}{" "}{say("post.opening")}</p>
        </>
      )}
    </section>
  );
}
