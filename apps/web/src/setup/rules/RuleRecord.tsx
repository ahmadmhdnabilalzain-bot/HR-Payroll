import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { KeyValues, RecordTabs } from "../../ui/templates";
import { packVersions, ruleById } from "./data";
import s from "./rules.module.css";
import { MEANS_KEY, StatusWord } from "./StatusWord";

/** One rule: its value, its source, and its history. */
export function RuleRecord(p: { id: string }) {
  const { lang, t } = useLocale();
  const { state } = useDemo();
  const r = ruleById(p.id);
  const back = { label: t("swSetup.shRules"),
    href: hrefOf("setup", "rules", "packs") };
  if (r === undefined) {
    return (
      <RecordTabs title={t("swSetup.rrNotFound")} back={back} stats={[]}
        lede={t("swSetup.rrNotFoundLede")} tabs={[]} />
    );
  }
  const edits = state.ruleEdits.filter((e) => e.key === r.id);
  const versions = packVersions().filter((v) => v.packId === r.packId);
  return (
    <RecordTabs title={r.text} back={back}
      stats={[{ label: t("swSetup.rlColValue"), value: r.value },
        { label: t("swSetup.shSource"),
          value: <StatusWord status={r.status} /> },
        { label: t("swSetup.rrInForce"),
          value: formatDate(r.effectiveFrom, lang) }]}
      tabs={[
        { id: "source", label: t("swSetup.shSource"), render: () => (
          <>
            <KeyValues items={[
              { label: t("swSetup.rrWhatSource"),
                value: r.sourceNote ?? t("swSetup.rrNoSource") },
              ...(r.sourceUrl === null ? [] : [{
                label: t("swSetup.rrAddress"), value: r.sourceUrl }]),
              { label: t("swSetup.rrWhatStatus"),
                value: t(MEANS_KEY[r.status]) },
              { label: t("swSetup.rlColSet"),
                value: t("swSetup.rrPackVersion", { pack: r.packName,
                  version: r.version }) },
            ]} />
            <p className={s.note}>{t("swSetup.rrNote")}</p>
          </>
        ) },
        { id: "history", label: t("swSetup.rrHistory"), render: () => (
          <ul className={s.history}>
            {edits.map((e) => (
              <li key={e.id}><span>{e.undone
                ? t("swSetup.setUndone", { what: e.what }) : e.what}
                <small>{e.who}, {e.role}</small></span>
                <span className={s.when}>{formatDate(e.on, lang)}</span></li>
            ))}
            {versions.map((v) => (
              <li key={v.version}><span>{t("swSetup.rrVersionInForce",
                { version: v.version })}
                <small>{t("swSetup.rrNoLater")}</small></span>
                <span className={s.when}>
                  {formatDate(v.effectiveFrom, lang)}</span></li>
            ))}
          </ul>
        ) },
      ]} />
  );
}
