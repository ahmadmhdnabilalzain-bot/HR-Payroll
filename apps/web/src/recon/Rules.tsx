import type { ReconPeriod } from "../demo/data/recon-types";
import { useDemo } from "../demo/state";
import { formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { dayMonth } from "../pay/derive";
import { mayPrepare, useRecon } from "./model";
import s from "./recon.module.css";

/**
 * What the reconciliation has learned, in plain words: each rule is
 * one tap taught on an exception and one tap to take back. A rule
 * only settles a line of the same kind; it never posts or pays.
 */
export function Rules(p: { period: ReconPeriod }) {
  const { lang } = useLocale();
  const toast = useToast();
  const { data, state, dispatch } = useDemo();
  const r = useRecon(p.period);
  const rules = state.recon.rules;
  const may = mayPrepare(state);
  return (
    <section className={s.stack} aria-label="Rules learned">
      <h2 className={s.h2}>Rules it has learned</h2>
      {rules.length === 0 ? (
        <p className={s.note}>None yet. When you settle a recurring bank
          charge, tap "and remember" and the next month settles itself.</p>
      ) : (
        <ul className={s.list}>
          {rules.map((x) => {
            const n = r.result.exceptions.filter((e) =>
              e.resolution?.auto === x.id).length;
            return (
              <li key={x.id} className={s.item}>
                <span className={s.itemMain}>
                  <span className={s.itemTitle}>{x.label}</span>
                  <span className={s.itemSub}>
                    {data.recon.resolutionWord[x.resolve]}. Taught by {" "}
                    {data.employee(x.by).name.en}, {dayMonth(x.on, lang)}.
                    Settled {formatNumber(n, lang)} {n === 1 ? "line"
                      : "lines"} in {r.label}.</span>
                </span>
                <span />
                {may ? (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => {
                      dispatch({ type: "recon-rule-remove", id: x.id });
                      toast.show("Rule removed", () => dispatch(
                        { type: "recon-rule-add", rule: x }));
                    }}>Remove rule</button>
                ) : <span />}
              </li>
            );
          })}
        </ul>
      )}
      <details>
        <summary>How lines are matched</summary>
        <ul>
          {data.recon.toleranceRules.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </details>
    </section>
  );
}
