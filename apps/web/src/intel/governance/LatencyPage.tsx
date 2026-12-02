import { useState } from "react";
import {
  LATENCY_KIND_WORD,
  LATENCY_KINDS,
  LATENCY_NOTE,
} from "../../demo/data/governance";
import type { LatencyCell, LatencyGrid }
  from "../../demo/data/governance-types";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { gate, viewerOf } from "./access";
import { Block, GovPage, NotOpen, SceneNote, Strip, govHref } from "./bits";
import { settingNow } from "./model";
import s from "./gov.module.css";
import { Card } from "../../ui/kit";

const level = (m: number | null, max: number): number =>
  m === null || max <= 0 ? 0 : Math.min(4, Math.max(1, Math.ceil(
    (m / max) * 4)));

/**
 * `#/intel/latency`: where approvals wait (spec 5). Median hours from
 * request to decision by the requester's department and the request
 * kind, and by approver ROLE. Process data: no person is named or
 * ranked, a group under the minimum is hidden, and a total that would
 * give a hidden cell away is hidden with it. The chairman reads it too.
 */
export function LatencyPage() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const v = viewerOf(data, state);
  const [by, setBy] = useState<"dept" | "role">("dept");
  const g = gate(v, "latency");
  if (g !== "ok") return <NotOpen off={g === "off"} />;
  const min = settingNow(state, "latency.minGroup");
  const grid = data.governance.grid(by, min);
  const records = data.governance.latency();
  const trail = records.filter((r) => r.source === "trail").length;
  const max = Math.max(0, ...grid.rows.flatMap((r) => r.cells)
    .map((c) => c.median ?? 0));
  return (
    <GovPage id="lat-h" title={t("swIntelGov.latTitle")}
      state={grid.grand.hidden ? { word: t("swW2B.latMedianHidden") }
        : { word: t("swW2B.latMedian",
          { n: String(grid.grand.median) }) }}
      lede={t("swIntelGov.latLede")}
      back={{ label: t("swIntelGov.govName"), href: govHref() }}>
      <Strip items={[[t("swIntelGov.latCounted"), records.length],
        [t("swIntelGov.latFromTrail"), trail],
        [t("swIntelGov.latSmallest"), min]]} />
      <Card variant="tinted" informational pad="none">
        <p className={s.note}>{LATENCY_NOTE}</p>
      </Card>
      <div className={s.row} role="group"
        aria-label={t("swIntelGov.latGroupBy")}>
        <button type="button" aria-pressed={by === "dept"}
          className={`${b.btn} ${by === "dept" ? b.primary : b.secondary}`}
          onClick={() => setBy("dept")}>
          {t("swIntelGov.latByDept")}</button>
        <button type="button" aria-pressed={by === "role"}
          className={`${b.btn} ${by === "role" ? b.primary : b.secondary}`}
          onClick={() => setBy("role")}>
          {t("swIntelGov.latByRole")}</button>
      </div>
      <Block id="lat-grid" title={by === "dept"
        ? t("swIntelGov.latHoursDept") : t("swIntelGov.latHoursRole")}>
        <Heat grid={grid} max={max} min={min}
          corner={by === "dept" ? t("swIntelGov.latCornerDept")
            : t("swIntelGov.latCornerRole")} />
      </Block>
      <p className={s.muted}>{t("swIntelGov.latSample")}</p>
      <SceneNote />
    </GovPage>
  );
}

function Cell(p: { c: LatencyCell; max: number; min: number }) {
  const { t } = useLocale();
  if (p.c.hidden) {
    return <td className={`${s.num} ${s.hiddenCell}`}
      title={t("swIntelGov.latFewerTitle", { min: p.min })}>
      {t("swIntelGov.latFewer", { min: p.min })}</td>;
  }
  return (
    <td className={`${s.num} ${s.heat}`}
      data-level={level(p.c.median, p.max)}>
      {t("swIntelGov.latHours", { n: p.c.median ?? "" })}{" "}
      <span className={s.muted}>({p.c.n})</span>
    </td>
  );
}

function Total(p: { c: LatencyCell | null; min: number }) {
  const { t } = useLocale();
  return p.c === null ? <td className={`${s.num} ${s.hiddenCell}`}
    title={t("swIntelGov.latHiddenTitle")}>
    {t("swIntelGov.latNotShown")}</td> : <td className={s.num}><strong>
    {t("swIntelGov.latHours", { n: p.c.median ?? "" })}</strong>
    {" "}<span className={s.muted}>({p.c.n})</span></td>;
}

function Heat(p: { grid: LatencyGrid; max: number; min: number;
  corner: string }) {
  const { t } = useLocale();
  return (
    <Card as="div" pad="none" container className={s.scroll}>
      <table className={s.table}>
        <caption className="visually-hidden">
          {t("swIntelGov.latCaption")}</caption>
        <thead>
          <tr><th scope="col">{p.corner}</th>
            {LATENCY_KINDS.map((k) => <th key={k} scope="col"
              className={s.num}>{LATENCY_KIND_WORD[k]}</th>)}
            <th scope="col" className={s.num}>
              {t("swIntelGov.latAllKinds")}</th></tr>
        </thead>
        <tbody>
          {p.grid.rows.map((r) => (
            <tr key={r.id}><th scope="row">{r.label}</th>
              {r.cells.map((c, i) => <Cell key={i} c={c} max={p.max}
                min={p.min} />)}
              <Total c={r.total} min={p.min} /></tr>))}
        </tbody>
        <tfoot>
          <tr><th scope="row">{t("swIntelGov.latAll")}</th>
            {p.grid.columns.map((c) => <Total key={c.id} c={c.total}
              min={p.min} />)}
            <Total c={p.grid.grand.hidden ? null : p.grid.grand}
              min={p.min} /></tr>
        </tfoot>
      </table>
    </Card>
  );
}
