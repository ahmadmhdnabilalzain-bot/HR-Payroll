import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { StatTile, StatusChip } from "../ui/kit";
import { CheckCircle2, CircleDashed, Clock, Laptop } from "../ui/kit/icons";
import { FilterList, Guide, PageHead } from "../ui/templates";
import { counts, lastSeen, mayAct } from "./model";
import type { DeviceRec } from "./state";
import { atText, formatName, kindWord } from "./words";
import s from "./devices.module.css";

/** `#/devices`: the registered readers, each a link to its record. */
export function Registry() {
  const { t } = useLocale();
  const { state } = useDemo();
  const act = mayAct(state.role);
  const waiting = counts(state.devicePunches).awaiting;
  const active = state.punchDevices
    .filter((d) => d.status === "active").length;
  const disabled = state.punchDevices.length - active;
  const last = (d: DeviceRec): string => {
    const at = lastSeen(d.code, state.devicePunches);
    return at === null ? t("devices.never") : atText(at);
  };
  if (state.punchDevices.length === 0) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={t("devices.title")} lede={t("devices.lede")} />
        <Guide title={t("devices.empty")} why={t("devices.emptyWhy")}
          steps={[t("devices.emptyS1"), t("devices.emptyS2"),
            t("devices.emptyS3")]}
          way={{ label: t("devices.toMatch", { n: waiting }),
            href: hrefOf("devices", "match") }}
          action={act ? <a className={`${b.btn} ${b.primary}`}
            href={hrefOf("devices", "new")}>{t("devices.register")}</a>
            : undefined} />
      </section>
    );
  }
  return (
    <FilterList<DeviceRec> title={t("devices.title")}
      lede={t("devices.lede")}
      meta={(
        <div className={s.meta}>
          <div className={s.tiles}>
            <StatTile flat icon={Laptop} label={t("devices.segAll")}
              value={state.punchDevices.length} />
            <StatTile flat icon={CheckCircle2}
              label={t("devices.segActive")} value={active} />
            <StatTile flat icon={CircleDashed}
              label={t("devices.segDisabled")} value={disabled} />
            <StatTile flat icon={Clock} label={t("devices.waiting")}
              value={waiting} />
          </div>
          <p className={s.muted}>{t("devices.fictional")}
            {act ? "" : ` ${t("devices.readOnly")}`}</p>
        </div>)}
      actions={(
        <span className={s.row}>
          {act && <a className={`${b.btn} ${b.primary}`}
            href={hrefOf("devices", "new")}>{t("devices.register")}</a>}
          {act && <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("devices", "import")}>
            {t("devices.importPunches")}</a>}
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("devices", "match")}>
            {t("devices.toMatch", { n: waiting })}</a>
        </span>)}
      rows={state.punchDevices} rowKey={(d) => d.code}
      searchText={(d) => `${d.code} ${d.site} ${formatName(d.adapterId)}`}
      rowHref={(d) => hrefOf("devices", "device", d.code)}
      segments={[
        { id: "all", label: t("devices.segAll"), match: () => true },
        { id: "active", label: t("devices.segActive"),
          match: (d) => d.status === "active" },
        { id: "off", label: t("devices.segDisabled"),
          match: (d) => d.status === "disabled" },
      ]}
      columns={[
        { key: "c", label: t("devices.colCode"), render: (d) => d.code },
        { key: "s", label: t("devices.colSite"), render: (d) => d.site },
        { key: "k", label: t("devices.colType"),
          render: (d) => kindWord(d.kind, t) },
        { key: "f", label: t("devices.colFormat"),
          render: (d) => formatName(d.adapterId) },
        { key: "t", label: t("devices.colStatus"), render: (d) => (
          <StatusChip tone={d.status === "active" ? "positive" : "neutral"}
            quiet>
            {t(d.status === "active" ? "devices.active"
              : "devices.disabled")}
          </StatusChip>) },
        { key: "l", label: t("devices.colLast"), end: true, render: last },
      ]}
      empty={t("devices.empty")} />
  );
}
