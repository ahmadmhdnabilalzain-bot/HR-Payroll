import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { FilterList, Sheet } from "../../ui/templates";
import {
  packVersions,
  ruleRows,
  STATUS_ORDER,
  STATUS_WORD,
  statusCounts,
  type RuleRow,
} from "./data";
import s from "./rules.module.css";
import { MEANS_KEY, StatusWord, WORD_KEY } from "./StatusWord";

/** S19: every rule, where it comes from, and what changed. */
export function RuleList() {
  const { lang, t } = useLocale();
  const { state } = useDemo();
  const [open, setOpen] = useState(false);
  const rows = [...ruleRows()];
  const counts = statusCounts();
  const packs = packVersions();
  const segments = [{ id: "all", label: t("swSetup.shAll"),
    match: () => true },
    ...STATUS_ORDER.filter((x) => counts[x] > 0).map((x) => ({
      id: x, label: t(WORD_KEY[x]), match: (r: RuleRow) => r.status === x }))];
  return (
    <>
      <FilterList title={t("swSetup.shRules")}
        lede={t("swSetup.rlLede", { rules: rows.length,
          packs: packs.length })}
        rows={rows} rowKey={(r) => r.id}
        searchText={(r) => `${r.text} ${r.value} ${r.packName} ` +
          `${STATUS_WORD[r.status]} ${r.sourceNote ?? ""} ${r.key}`}
        rowHref={(r) => hrefOf("setup", "rules", "packs", r.id)}
        segments={segments}
        columns={[
          { key: "t", label: t("swSetup.rlColRule"), render: (r) => r.text },
          { key: "v", label: t("swSetup.rlColValue"),
            render: (r) => r.value },
          { key: "p", label: t("swSetup.rlColSet"),
            render: (r) => r.packName },
          { key: "s", label: t("swSetup.shSource"),
            render: (r) => <StatusWord status={r.status} /> },
        ]}
        empty={t("swSetup.rlEmpty")}
        actions={<><a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("setup", "rule-change")}>
          {t("swSetup.rlWaiting")}</a>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setOpen(true)}>{t("swSetup.rlChangeLog")}</button></>}
            />
      <Sheet open={open} title={t("swSetup.rlChangeLog")} onClose={() =>
        setOpen(false)}>
        <div className={s.sheetBody}>
          <h3>{t("swSetup.rlSetsInUse")}</h3>
          <ul className={s.history}>
            {packs.map((v) => (
              <li key={v.packId}>
                <span>{v.name}<small>{t("swSetup.rlVersion",
                  { version: v.version, rules: v.rules })}</small></span>
                <span className={s.when}>
                  {formatDate(v.effectiveFrom, lang)}</span>
              </li>
            ))}
          </ul>
          <h3>{t("swSetup.rlCompany")}</h3>
          {state.ruleEdits.length === 0 ? (
            <p>{t("swSetup.rlNoChanges")}</p>
          ) : (
            <ul className={s.history}>
              {state.ruleEdits.map((e) => (
                <li key={e.id}>
                  <span>{e.undone ? t("swSetup.setUndone", { what: e.what })
                    : e.what}
                    <small>{e.who}, {e.role}</small></span>
                  <span className={s.when}>{formatDate(e.on, lang)}</span>
                </li>
              ))}
            </ul>
          )}
          <h3>{t("swSetup.rlSourcesMean")}</h3>
          <ul className={s.history}>
            {STATUS_ORDER.map((x) => (
              <li key={x}><span>{t(WORD_KEY[x])}
                <small>{t(MEANS_KEY[x])}</small></span></li>
            ))}
          </ul>
        </div>
      </Sheet>
    </>
  );
}
