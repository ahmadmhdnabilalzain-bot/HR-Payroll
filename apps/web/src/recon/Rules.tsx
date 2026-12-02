import type { ReconPeriod } from "../demo/data/recon-types";
import { useDemo } from "../demo/state";
import { formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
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
  const { lang, t } = useLocale();
  const toast = useToast();
  const { data, state, dispatch } = useDemo();
  const r = useRecon(p.period);
  const rules = state.recon.rules;
  const may = mayPrepare(state);
  return (
    <Card container as="section" pad="md" ariaLabel={t("swRecon.rulesLabel")}
      className={s.stack}>
      <SectionHeader level={2} title={t("swRecon.rulesTitle")} />
      {rules.length === 0 ? (
        <p className={s.note}>{t("swRecon.rulesNone")}</p>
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
                    {t("swRecon.rulesTaught", {
                      word: data.recon.resolutionWord[x.resolve],
                      who: data.employee(x.by).name.en,
                      date: dayMonth(x.on, lang),
                      n: formatNumber(n, lang), count: n,
                      label: r.label })}</span>
                </span>
                <span />
                {may ? (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => {
                      dispatch({ type: "recon-rule-remove", id: x.id });
                      toast.show(t("swRecon.rulesRemoved"), () => dispatch(
                        { type: "recon-rule-add", rule: x }));
                    }}>{t("swRecon.rulesRemove")}</button>
                ) : <span />}
              </li>
            );
          })}
        </ul>
      )}
      <details>
        <summary>{t("swRecon.rulesHow")}</summary>
        <ul>
          {data.recon.toleranceRules.map((x) => <li key={x}>{x}</li>)}
        </ul>
      </details>
    </Card>
  );
}
