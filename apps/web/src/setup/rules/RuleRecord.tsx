import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card, StatTile } from "../../ui/kit";
import { maskNode, useMaskText } from "../../ui/mask";
import { PageFoot, PageHead } from "../../ui/templates";
import { packVersions, ruleById } from "./data";
import s from "./rules.module.css";
import { MEANS_KEY, StatusWord } from "./StatusWord";

/** One rule: its value, its source, and its history. */
export function RuleRecord(p: { id: string }) {
  const { lang, t } = useLocale();
  const { state } = useDemo();
  const mask = useMaskText();
  const [own, setOwn] = useState("source");
  const r = ruleById(p.id);
  const back = { label: t("swSetup.shRules"),
    href: hrefOf("setup", "rules", "packs") };
  if (r === undefined) {
    return (
      <div className={s.page}>
        <PageHead title={t("swSetup.rrNotFound")} back={back}
          lede={t("swSetup.rrNotFoundLede")}
          state={{ word: t("tpl.stateOpen") }} />
        <PageFoot />
      </div>
    );
  }
  const edits = state.ruleEdits.filter((e) => e.key === r.id);
  const versions = packVersions().filter((v) => v.packId === r.packId);
  const stats = [
    { label: t("swSetup.rlColValue"), value: r.value },
    { label: t("swSetup.shSource"),
      value: <StatusWord status={r.status} /> },
    { label: t("swSetup.rrInForce"),
      value: formatDate(r.effectiveFrom, lang) },
  ];
  const tabs = [
    { id: "source", label: t("swSetup.shSource"), render: () => (
      <>
        <dl className={s.kv}>
          {[
            { label: t("swSetup.rrWhatSource"),
              value: r.sourceNote ?? t("swSetup.rrNoSource") },
            ...(r.sourceUrl === null ? [] : [{
              label: t("swSetup.rrAddress"), value: r.sourceUrl }]),
            { label: t("swSetup.rrWhatStatus"),
              value: t(MEANS_KEY[r.status]) },
            { label: t("swSetup.rlColSet"),
              value: t("swSetup.rrPackVersion", { pack: r.packName,
                version: r.version }) },
          ].map((x) => (
            <div key={x.label}>
              <dt>{x.label}</dt>
              <dd>{maskNode(mask, x.value)}</dd>
            </div>
          ))}
        </dl>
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
  ];
  const current = tabs.find((x) => x.id === own) ?? tabs[0];
  return (
    <div className={s.page}>
      <PageHead title={r.text} back={back}
        state={{ word: t("tpl.stateOpen") }} />
      <div className={s.recordGrid}>
        <aside className={s.side} aria-label={t("tpl.summary")}>
          {stats.map((x) => (
            <StatTile key={x.label} flat label={x.label}
              value={maskNode(mask, x.value)} />
          ))}
        </aside>
        <Card as="section" pad="none" className={s.main}>
          <div className={s.tabs} role="tablist">
            {tabs.map((x) => (
              <button key={x.id} type="button" role="tab"
                id={`tab-${x.id}`} aria-selected={x.id === current?.id}
                aria-controls={`tabpanel-${x.id}`}
                onClick={() => setOwn(x.id)}>{x.label}</button>
            ))}
          </div>
          {current !== undefined && (
            <div role="tabpanel" id={`tabpanel-${current.id}`}
              aria-labelledby={`tab-${current.id}`} className={s.panel}>
              {current.render()}
            </div>
          )}
        </Card>
      </div>
      <PageFoot />
    </div>
  );
}
