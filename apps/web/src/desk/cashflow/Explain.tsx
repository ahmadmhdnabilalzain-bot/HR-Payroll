import { useLocale } from "../../i18n/LocaleProvider";
import { formatDate } from "../../i18n/format";
import { Drawer } from "../../ui/Drawer";
import { Money } from "../../ui/Money";
import s from "../desk.module.css";
import own from "./Cashflow.module.css";
import { explainOf, type Forecast, type Pick } from "./model";
import { useWords } from "./words";

/**
 * "Why this figure": the inputs, the rule and the arithmetic of one
 * figure, line by line, and the basis ("as we read it"). Every amount
 * is a <Money/>, so Hide amounts masks it here too.
 */
export function Explain(p: { f: Forecast; pick: Pick | null;
  onClose(): void }) {
  const say = useWords();
  const { lang } = useLocale();
  const ex = p.pick === null ? null : explainOf(p.f, p.pick);
  const date = (v: Record<string, string> | undefined) =>
    v === undefined ? {} : Object.fromEntries(Object.entries(v).map(
      ([k, x]) => [k, k === "date" ? formatDate(x, lang) : x]));
  return (
    <Drawer open={ex !== null} onClose={p.onClose}
      title={say("whyTitle")}
      {...(ex === null ? {} : { lede: say(ex.title) })}>
      {ex !== null && (
        <>
          <ul className={own.lines} aria-label={say("whyTitle")}>
            {ex.lines.map((l, i) => (
              <li key={`${l.key}-${String(i)}`} className={own.line}>
                <span>{say(l.key, date(l.vars))}</span>
                {l.fils !== undefined && <Money value={l.fils}
                  size={l.total === true ? "md" : "sm"} />}
              </li>))}
          </ul>
          {ex.rules.map((k) => <p key={k} className={s.basis}>{say(k)}</p>)}
        </>)}
    </Drawer>
  );
}
