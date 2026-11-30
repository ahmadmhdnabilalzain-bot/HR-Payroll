import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { FilterList } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { Status, usePrivacyView } from "./common";
import { pseudonyms } from "./removal";
import { handlingOf } from "./removal-data";
import { shownPseudonym } from "./removal-view";
import { useSay } from "./removal-words";
import s from "./privacy.module.css";

/**
 * S26: which leaver records a retention run would remove today, from
 * the periods on the Privacy and retention page. It asks for sign-off.
 * Nothing is deleted in the demo.
 */
export function Run() {
  const v = usePrivacyView();
  const toast = useToast();
  const say = useSay();
  const { t } = useLocale();
  const pseudo = pseudonyms(v.state.removalLog);
  const rows = v.src.run(v.months);
  const due = rows.filter((r) => r.state === "due").length;
  const signed = v.state.retentionSignoff;
  const sign = (): void => {
    v.dispatch({ type: "retention-sign", stamp: v.stamp() });
    toast.show(t("swSetup.runToast"),
      () => v.dispatch({ type: "retention-unsign" }));
  };
  const lede = signed !== null
    ? t("swSetup.runLedeSigned", { stamp: v.stampText(signed) })
    : due === 0 ? t("swSetup.runLedeNone")
      : t("swSetup.runLedeDue", { count: due });
  const action = signed !== null ? (v.canEdit && (
    <button type="button" className={`${b.btn} ${b.secondary} ${s.tap}`}
      onClick={() => v.dispatch({ type: "retention-unsign" })}>
      {t("swSetup.runReopen")}</button>)) : v.canEdit && (
    <button type="button" className={`${b.btn} ${b.primary} ${s.tap}`}
      disabled={due === 0}
      title={due === 0 ? t("swSetup.runNothingDue") : undefined}
      onClick={sign}>{t("swSetup.runSignOff")}</button>);
  return (
    <FilterList title={t("swSetup.runTitle")} lede={lede} rows={rows}
      rowKey={(r) => r.id}
      searchText={(r) => `${pseudo.get(r.employeeId) ?? r.name} ` +
        r.category}
      actions={action === false ? undefined : action}
      segments={[{ id: "all", label: t("swSetup.shAll"), match: () => true },
      { id: "due", label: t("swSetup.runSegRemoved"),
        match: (r) => r.state === "due" },
      { id: "keep", label: t("swSetup.shKept"),
        match: (r) => r.state === "keep" }]}
      columns={[
        { key: "n", label: t("swSetup.runColLeaver"), render: (r) => {
          const p = pseudo.get(r.employeeId);
          return p === undefined ? r.name : shownPseudonym(v.lang, p);
        } },
        { key: "c", label: t("swSetup.regColKind"),
          render: (r) => r.category },
        { key: "l", label: t("swSetup.runColLeft"),
          render: (r) => r.leftOn.display },
        { key: "u", label: t("swSetup.runColUntil"),
          render: (r) => r.keepUntil.display },
        { key: "s", label: t("swSetup.shResult"), end: true, render: (r) => {
          // Removed on request (24dc): identity and health went at the
          // removal; the rest follows the period as before.
          const h = pseudo.has(r.employeeId) ? handlingOf(r.categoryId)
            : "keep";
          return h !== "keep" ? <Status tone="ok">{say(h === "anonymise"
            ? "run.anon" : "run.removed")}</Status> : r.state ===
          "due" ? <Status tone="warn">{signed !== null
            ? t("swSetup.runSignedOff") : t("swSetup.runSegRemoved")}</Status>
            : <Status tone="ok">{t("swSetup.shKept")}</Status>;
        } },
      ]}
      empty={t("swSetup.runEmpty")} />
  );
}
