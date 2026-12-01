import {
  DEMO_READER_NAME,
  demoSyncUntil,
} from "@payroll/time-client/devices";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import type { DeviceRec } from "../devices/state";
import { kindWord } from "../devices/words";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { FilterList, Guide, PageFoot, PageHead } from "../ui/templates";
import { bookedExplanation } from "./explain";
import { HealthTile } from "./Health";
import { health, nextSlot, registered } from "./model";
import { useReader } from "./useReader";
import { atText } from "./words";
import s from "./readersync.module.css";

/**
 * `#/readers`: the readers in the registry (the devices registry), the
 * Demo reader's run button, the punches booked from reader and, for
 * IT, the health tile.
 */
export function Readers() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const r = useReader();
  const h = health(state);
  const demo = registered(state);
  const lastSync = (d: DeviceRec): string => {
    const runs = state.readerRuns.filter((x) => x.deviceCode === d.code);
    return atText(runs.at(-1)?.until ?? null, t);
  };
  const controls = (
    <span className={s.row}>
      {r.act && demo === undefined && (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={r.register}>{t("readersync.registerDemo")}</button>)}
      {r.act && demo !== undefined && (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={r.run}>{t("readersync.runDemo")}</button>)}
      <a className={`${b.btn} ${b.secondary}`}
        href={hrefOf("readers", "runs")}>
        {t("readersync.toLog", { n: state.readerRuns.length })}</a>
      <a className={`${b.btn} ${b.secondary}`}
        href={hrefOf("devices", "match")}>{t("readersync.toMatch")}</a>
      {r.act && (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => r.switchTo(false)}>
          {t("readersync.switchOff")}</button>)}
    </span>);
  const meta = (
    <div className={s.block}>
      <p className={s.muted} data-testid="rs-demo-note">
        {t("readersync.demoNote")}
        {r.act ? "" : ` ${t("readersync.readOnly")}`}</p>
      <p className={s.muted}>{t("readersync.isOn")}</p>
      {demo !== undefined && (
        <p className={s.muted}>{t("readersync.nextRun", { time: atText(
          demoSyncUntil(data.people.asOf, nextSlot(state)), t) })}</p>)}
      <p data-testid="rs-booked">{t("readersync.booked")}:{" "}
        <Explainable explanation={bookedExplanation(state.readerRuns,
          h.booked, t)}>{String(h.booked)}</Explainable></p>
      <HealthTile />
    </div>);
  if (state.punchDevices.length === 0) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={t("readersync.title")}
          lede={t("readersync.lede")} meta={meta} actions={controls} />
        <Guide title={t("readersync.emptyTitle")}
          why={t("readersync.emptyWhy")}
          steps={[t("readersync.emptyS1"), t("readersync.emptyS2"),
            t("readersync.emptyS3")]}
          way={{ label: t("readersync.toLog", {
            n: state.readerRuns.length }), href: hrefOf("readers", "runs") }}
        />
        <PageFoot />
      </section>
    );
  }
  return (
    <FilterList<DeviceRec> title={t("readersync.title")}
      lede={t("readersync.lede")} meta={meta} actions={controls}
      rows={state.punchDevices} rowKey={(d) => d.code}
      searchText={(d) => `${d.code} ${d.site}`}
      rowHref={(d) => hrefOf("devices", "device", d.code)}
      segments={[
        { id: "all", label: t("readersync.segAll"), match: () => true },
      ]}
      columns={[
        { key: "c", label: t("readersync.colCode"), render: (d) => d.code },
        { key: "s", label: t("readersync.colSite"), render: (d) => d.site },
        { key: "k", label: t("readersync.colType"),
          render: (d) => kindWord(d.kind, t) },
        { key: "n", label: t("readersync.colConnector"), render: (d) =>
          d.code === demo?.code ? DEMO_READER_NAME
            : t("readersync.connectorNone") },
        { key: "t", label: t("readersync.colStatus"), render: (d) =>
          t(d.status === "active" ? "readersync.active"
            : "readersync.disabled") },
        { key: "l", label: t("readersync.colLast"), end: true,
          render: lastSync },
      ]}
      empty={t("readersync.emptyTitle")} />
  );
}
