import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { ViewProps } from "../views";
import { Drafts } from "./Drafts";
import { Mine } from "./Mine";
import { Overview } from "./Overview";
import { ProjectPage } from "./ProjectPage";
import { DEFAULT_PERIOD, PERIODS } from "./seed";
import { seesAll, seesBilling } from "./select";
import s from "./billing.module.css";

const MONTH = /^\d{4}-\d{2}$/;
const monthOr = (x: string | undefined): string =>
  x !== undefined && MONTH.test(x) && PERIODS.includes(x) ? x
    : DEFAULT_PERIOD;

/**
 * `#/billing`, `#/billing/<month>`, `#/billing/project/<id>/<month>`,
 * `#/billing/drafts/<month>`, `#/billing/mine/<month>`. The IT manager
 * sees nothing here (rates and values are pay); a person sees only
 * their own hours; HR, the General manager and managers see every
 * project.
 */
export function BillingView(p: ViewProps) {
  const { t } = useLocale();
  const { state } = useDemo();
  if (!seesBilling(state.role)) return <p className={s.quiet}>
    {t("billing.outside")}</p>;
  const [a, b, c] = p.rest;
  if (!seesAll(state.role)) return <Mine period={monthOr(
    a === "mine" ? b : a)} />;
  if (a === "mine") return <Mine period={monthOr(b)} />;
  if (a === "drafts") return <Drafts period={monthOr(b)} />;
  if (a === "project" && b !== undefined) return <ProjectPage id={b}
    period={monthOr(c)} />;
  return <Overview period={monthOr(a)} />;
}
