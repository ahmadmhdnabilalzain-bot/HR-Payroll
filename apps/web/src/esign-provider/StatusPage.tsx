import { Outside } from "../shell/Outside";
import { Card } from "../ui/kit";
import { FilterList } from "../ui/templates";
import { canSee, OffPage, statusHref, useEp } from "./Parts";
import {
  changedOf,
  docIdsSent,
  latestSend,
  outForSignature,
  stateOf,
} from "./model";
import css from "./esignProvider.module.css";

/**
 * `#/esign-provider/status`: every document sent for signature, with
 * its route, the provider state and when that last changed. Each row
 * opens the document's own status panel. With the switch off the page
 * shows only the switch and one line.
 */
export function StatusPage() {
  const { t, state, enabled, log, when, word } = useEp();
  if (!canSee(state.role)) return <Outside />;
  if (!enabled) {
    return <OffPage title={t("esignProvider.statusTitle")}
      lede={t("esignProvider.statusLede")} />;
  }
  const rows = docIdsSent(log).flatMap((id) => {
    const last = latestSend(log, id);
    if (last === null) return [];
    const env = last.envelope?.envelopeId ?? null;
    const at = env === null ? { on: last.on, time: last.time }
      : changedOf(log, env);
    return [{ id, title: last.title,
      route: last.route === "provider" ? t("esignProvider.routeProvider")
        : t("esignProvider.routeBuiltIn"),
      state: env === null ? t("esignProvider.stateBuiltIn")
        : word(stateOf(log, env)),
      changed: at === null ? "" : when(at.on, at.time) }];
  });
  const out = outForSignature(log).length;
  return (
    <FilterList title={t("esignProvider.statusTitle")}
      lede={t("esignProvider.statusLede")}
      meta={(
        <Card container pad="md">
          <p className={css.note}>
            {t("esignProvider.outCount")}: {out}</p>
          <details className={css.figure}>
            <summary>{t("esignProvider.outWhy")}</summary>
            <p className={css.note}>{t("esignProvider.outWhyText")}</p>
          </details>
        </Card>)}
      rows={rows} rowKey={(r) => r.id} searchText={(r) => r.title}
      rowHref={(r) => statusHref(r.id)}
      columns={[
        { key: "d", label: t("esignProvider.colDocument"),
          render: (r) => r.title },
        { key: "r", label: t("esignProvider.colRoute"),
          render: (r) => r.route },
        { key: "s", label: t("esignProvider.colState"),
          render: (r) => r.state },
        { key: "c", label: t("esignProvider.colChanged"),
          render: (r) => r.changed },
      ]}
      empty={t("esignProvider.statusEmpty")} />
  );
}
