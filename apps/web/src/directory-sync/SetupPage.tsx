import {
  DIR_ATTRIBUTES,
  DIR_CONNECTOR_IDS,
  DIR_CONNECTOR_LABELS,
  DIR_DEFAULT_GROUP_SEATS,
  DIR_SEAT_IDS,
  SYNC_FIELDS,
  WINNERS,
  type DirAttribute,
  type SyncField,
  type Winner,
} from "@payroll/engine";
import { seatLabelOf } from "../demo/data/adapter";
import { useState } from "react";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Page } from "../ledger/bits";
import { PageFoot, PageHead } from "../ui/templates";
import l from "../ledger/ledger.module.css";
import { hrefOf } from "../demo/route";
import { type DirMapping, mappingOf } from "./model";
import { useDir } from "./useDir";
import { FeatureRow } from "../feature-switch/FeatureRow";
import { featureSectionOn } from "../feature-switch/mirror";
import fs from "../feature-switch/switch.module.css";
import type { DirWhy } from "./rules";
import { WHY_KEY } from "./why";

/** The directory groups the Demo connectors hold: one per seat, plus a
 * pilot group that is not mapped to any seat. */
const GROUP_IDS = [...Object.keys(DIR_DEFAULT_GROUP_SEATS),
  "zarqan-grp-pilot"];

/**
 * `#/directory-sync/setup`: the Setup switch (the feature switch, off by
 * default), the two
 * Demo connectors, the attribute mapping, the group-to-seat map and the
 * conflict rules. Nothing here reads a directory or changes a record:
 * the switch and the choices are logged, and a run does the rest.
 */
export function SetupPage() {
  const o = useDir();
  const { now, edit, tk, step } = o;
  const [map, setMap] = useState<DirMapping>(() => mappingOf(
    o.state.dirLog));
  const [why, setWhy] = useState<DirWhy | null>(null);
  if (!o.see) return <Outside />;
  const run = (s: Parameters<typeof step>[0]): void => {
    setWhy(step(s));
  };
  const setting = now.setting;
  const seatLabel = (id: string): string =>
    seatLabelOf(id);
  const setAttr = (a: DirAttribute, v: string): void => setMap({ ...map,
    attrs: { ...map.attrs, [a]: v === "" ? null : v as SyncField } as
      typeof map.attrs });
  const setGroup = (g: string, v: string): void => setMap({ ...map,
    groupSeats: v === "" ? Object.fromEntries(Object.entries(
      map.groupSeats).filter(([k]) => k !== g))
      : { ...map.groupSeats, [g]: v } });
  const setWinner = (f: SyncField, v: string): void => setMap({ ...map,
    winners: { ...map.winners, [f]: v as Winner } });
  return (
    <Page>
      <PageHead title={tk("directorySync.title")}
        lede={tk("directorySync.lede")} />
      <section className={l.card} aria-label={tk("directorySync.switch")}>
        <ul className={fs.list}>
          <FeatureRow feature="directory-sync" />
        </ul>
        <p className={l.note}>{tk("directorySync.switchHelp")}</p>
        <p className={l.note}>{tk("directorySync.demoNote")}</p>
        {!edit && <p className={l.note}>{tk("directorySync.readOnly")}</p>}
      </section>
      <section className={l.card} aria-label={tk("directorySync.connectors")}>
        <h2 className={l.h2}>{tk("directorySync.connectors")}</h2>
        <p className={l.note}>{tk("directorySync.connectorsHelp")}</p>
        {DIR_CONNECTOR_IDS.map((id) => (
          <label key={id} className={l.note}>
            <input type="radio" name="dir-connector"
              checked={setting.connector === id} disabled={!edit}
              onChange={() => run({ kind: "setting",
                connector: id })} />{" "}
            {DIR_CONNECTOR_LABELS[id]}{" "}
            <span className={l.note}>{tk("directorySync.demoTag")}</span>
          </label>))}
      </section>
      <section className={l.card} aria-label={tk("directorySync.mapping")}>
        <h2 className={l.h2}>{tk("directorySync.mapping")}</h2>
        <p className={l.note}>{tk("directorySync.mappingHelp")}</p>
        <p className={l.note}>{tk("directorySync.joinKey")}</p>
        <table className={l.table}>
          <tbody>{DIR_ATTRIBUTES.map((a) => (
            <tr key={a}>
              <th scope="row">{tk(`directorySync.attr.${a}`)}</th>
              <td>
                <select className={l.select} disabled={!edit}
                  aria-label={tk(`directorySync.attr.${a}`)}
                  value={map.attrs[a] ?? ""}
                  onChange={(e) => setAttr(a, e.target.value)}>
                  <option value="">{tk("directorySync.notSynced")}</option>
                  {SYNC_FIELDS.map((f) => <option key={f} value={f}>
                    {tk(`directorySync.field.${f}`)}</option>)}
                </select>
              </td>
            </tr>))}
          </tbody>
        </table>
        <h2 className={l.h2}>{tk("directorySync.groupMapping")}</h2>
        <p className={l.note}>{tk("directorySync.groupMappingHelp")}</p>
        <table className={l.table}>
          <tbody>{GROUP_IDS.map((g) => (
            <tr key={g}>
              <th scope="row" className={l.mono}>{g}</th>
              <td>
                <select className={l.select} disabled={!edit}
                  aria-label={g} value={map.groupSeats[g] ?? ""}
                  onChange={(e) => setGroup(g, e.target.value)}>
                  <option value="">{tk("directorySync.notMapped")}</option>
                  {DIR_SEAT_IDS.map((s) => <option key={s} value={s}>
                    {seatLabel(s)}</option>)}
                </select>
              </td>
            </tr>))}
          </tbody>
        </table>
        <h2 className={l.h2}>{tk("directorySync.rules")}</h2>
        <p className={l.note}>{tk("directorySync.rulesHelp")}</p>
        <table className={l.table}>
          <thead><tr>
            <th scope="col">{tk("directorySync.ruleField")}</th>
            <th scope="col">{tk("directorySync.ruleWinner")}</th>
          </tr></thead>
          <tbody>{SYNC_FIELDS.map((f) => (
            <tr key={f}>
              <th scope="row">{tk(`directorySync.field.${f}`)}</th>
              <td>
                <select className={l.select} disabled={!edit}
                  aria-label={tk(`directorySync.field.${f}`)}
                  value={map.winners[f]}
                  onChange={(e) => setWinner(f, e.target.value)}>
                  {WINNERS.map((w) => <option key={w} value={w}>
                    {tk(`directorySync.win.${w}`)}</option>)}
                </select>
              </td>
            </tr>))}
          </tbody>
        </table>
        <div className={l.acts}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!edit} onClick={() => run({ kind: "mapping",
              attrs: map.attrs, groupSeats: map.groupSeats,
              winners: map.winners })}>{tk("directorySync.save")}</button>
          {/* Each link shows only where its page opens: the same gate
            the view uses (views), so a link never leads to "not on". */}
          {featureSectionOn("directory-sync", ["run"]) && (
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("directory-sync", "run")}>
              {tk("directorySync.toRun")}</a>)}
          {featureSectionOn("directory-sync", ["log"]) && (
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("directory-sync", "log")}>
              {tk("directorySync.toLog")}</a>)}
        </div>
      </section>
      {why !== null && <p className={l.alert} role="alert">
        {tk(WHY_KEY[why])}</p>}
      <PageFoot />
    </Page>
  );
}
