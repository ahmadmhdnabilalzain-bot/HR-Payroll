import type { WpsState } from "@payroll/tenant";
import { useState } from "react";
import { ExplainLink } from "../../components/explain";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { meOf, stampNow } from "../../payrun/flow/view";
import { wps as tenantRoute } from "../../tenant/tenant";
import { buttonClass } from "../../ui/Button";
import { Outside } from "../../shell/Outside";
import { Card, SectionHeader } from "../../ui/kit";
import { Empty } from "../../ui/templates/Empty";
import { PageHead } from "../../ui/templates/PageHead";
import { useToast } from "../../ui/Toast";
import { routeExplain, routeWord } from "./explain";
import { mayChangeRoute, WPS_ROUTES } from "./state";
import s from "./wps-route.module.css";

/**
 * `#/setup/wps-route`: the company's salary file route. HR and the
 * General manager choose; each change is audited and can be put back
 * from the confirmation. Nothing here says which route the law asks
 * of the company: that is the company's decision, with its evidence.
 * Visual v2: the kit head and cards on one column; the choice is a
 * list of hairline rows, each a radio.
 */
export function WpsRoute() {
  const { data, state, dispatch } = useDemo();
  const { t, lang } = useLocale();
  const toast = useToast();
  const now: WpsState = state.wpsRoute.chosen ?? tenantRoute();
  const [pick, setPick] = useState<WpsState>(now);
  const may = mayChangeRoute(state);
  const same = pick === now;
  const name = (r: WpsState): string => routeWord(t, r);
  const change = (to: WpsState): void => {
    dispatch({ type: "wps-route-set", from: now, to,
      by: meOf(data, state), on: stampNow(data) });
  };
  const save = (): void => {
    if (!may || same) return;
    const was = now;
    change(pick);
    toast.show(t("wpsroute.saved", { route: name(pick) }), () => {
      // Putting it back is a change of its own, kept in the log.
      dispatch({ type: "wps-route-set", from: pick, to: was,
        by: meOf(data, state), on: stampNow(data) });
      setPick(was);
      toast.show(t("wpsroute.undone", { route: name(was) }));
    });
  };
  if (state.role !== "hr" && state.role !== "gm") {
    return <Outside missing />;
  }
  const explanation = routeExplain(t, now, data.headline().sifPeople);
  return (
    <div className={s["page"]} data-d="wps-route">
      <PageHead title={t("wpsroute.title")} crumbs={[
        { label: t("shell.navSetup"), href: hrefOf("setup") }]}
        lede={t("wpsroute.lede")}
        state={{ word: name(now) }} />
      <Card container pad="md">
        <div className={s["now"]}>
          <span className={s["muted"]}>{t("wpsroute.current")}</span>
          <span className={s["nowWord"]}>{name(now)}</span>
          <ExplainLink explanation={explanation}>
            {t("wpsroute.why")}</ExplainLink>
        </div>
      </Card>
      <Card as="section" labelledBy="wps-choose" container pad="none">
        <form className={s["choose"]} onSubmit={(e) => {
          e.preventDefault();
          save();
        }}>
          <fieldset className={s["group"]} disabled={!may}>
            <legend id="wps-choose" className={s["legend"]}>
              {t("wpsroute.choose")}</legend>
            <div className={s["options"]}>
              {WPS_ROUTES.map((r) => (
                <label key={r} className={s["option"]}>
                  <input type="radio" name="wps-route" value={r}
                    checked={pick === r} onChange={() => setPick(r)} />
                  <span className={s["optionText"]}>
                    <span className={s["optionName"]}>{name(r)}</span>
                    <span className={s["optionHelp"]}>
                      {t(`wpsroute.${r}Help`)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className={s["muted"]}>{t("wpsroute.reissue")}</p>
          <div className={s["actions"]}>
            {may ? (
              <button type="submit" className={buttonClass("primary")}
                disabled={same}>{t("wpsroute.save")}</button>
            ) : <p className={s["muted"]}>{t("wpsroute.notYours")}</p>}
            {may && same && state.wpsRoute.log.length > 0 && (
              <span className={s["muted"]}>{t("wpsroute.same")}</span>)}
          </div>
        </form>
      </Card>
      <Card as="section" labelledBy="wps-log" informational pad="md">
        <SectionHeader level={2} id="wps-log"
          title={t("wpsroute.logTitle")} />
        {state.wpsRoute.log.length === 0
          ? <Empty compact title={t("wpsroute.logNone")} /> : (
            <ol className={s["log"]}>
              {[...state.wpsRoute.log].reverse().map((e) => (
                <li key={e.seq}>{t("wpsroute.logLine", {
                  who: data.employee(e.by).name[lang],
                  from: name(e.from), to: name(e.to),
                  date: formatDate(e.on.slice(0, 10), lang) })}</li>
              ))}
            </ol>)}
      </Card>
    </div>
  );
}
