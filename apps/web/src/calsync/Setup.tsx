import { useState } from "react";
import type { CalsyncDirection } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { RowLink } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { Card, SectionHeader, StatusChip, type KitTone } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import { COMPANY, settingOf, type SyncItem } from "./state";
import { demoSeed, everyoneOf, planSync } from "./sync";
import { useCalWords, type WordKey } from "./words";
import s from "./calsync.module.css";

const DIRS: readonly CalsyncDirection[] = ["out", "in", "both"];
const KIND: Record<SyncItem["kind"], WordKey> = { create: "kind.create",
  update: "kind.update", delete: "kind.delete", forget: "kind.forget",
  import: "kind.import", flag: "kind.flag" };
const KIND_TONE: Record<SyncItem["kind"], KitTone> = { create: "positive",
  update: "info", delete: "critical", forget: "neutral", import: "info",
  flag: "attention" };

/**
 * `#/calsync`: Setup, Calendar sync (HR and the General manager). It
 * always opens, so it can switch the feature on. Live by default.
 */
export function CalsyncSetup() {
  const w = useCalWords();
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const c = state.calsync;
  const now = settingOf(c);
  const [on, setOn] = useState<boolean>(now.enabled);
  const [dir, setDir] = useState<CalsyncDirection>(now.direction);
  const [who, setWho] = useState<string>(COMPANY);
  const [open, setOpen] = useState<SyncItem | null>(null);
  if (state.role !== "hr" && state.role !== "gm") {
    return <p className={s.muted}>{w("outside")}</p>;
  }
  const may = !state.readOnly;
  const me = personFor(data, state.role);
  const asOf = data.people.asOf;
  const name = (id: string): string => id === COMPANY ? w("conn.company")
    : data.people.person(id)?.name[lang] ?? id;
  const everyone = everyoneOf(data);
  const keys = Object.keys(c.connections);
  const ready = now.enabled && keys.length > 0;
  const sync = (): void => {
    const { plan, people } = planSync(data, state);
    dispatch({ type: "cal-sync", by: me, on: asOf, people,
      direction: now.direction, outbound: plan.outbound,
      inbound: plan.inbound, flags: plan.flags, counts: plan.counts });
    toast.show(w("sync.done"));
  };
  const mapped = Object.entries(c.mapping).map(([leaveUid, m]) => ({
    uid: m.remoteUid, leaveUid }))
    .filter((m) => c.remote.some((e) => e.uid === m.uid && !e.deleted));
  const first = mapped[0];
  const change = (kind: "delete" | "shift"): void => {
    if (first === undefined) return;
    dispatch({ type: "cal-demo-change", by: me, on: asOf,
      uid: first.uid, change: kind });
    toast.show(w("demo.done"));
  };
  return (
    <div className={s.frame}>
      <PageHead title={w("title")} lede={w("lede")} />
      <Card variant="tinted" tone="info" pad="md" informational>
        <p className={s.privacy}><strong>{w("privacy.title")}.</strong>{" "}
          {w("privacy.body")}</p>
      </Card>
      <Card pad="md" container>
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          dispatch({ type: "cal-settings", by: me, on: asOf,
            enabled: on, direction: dir });
          toast.show(w("saved"));
        }}>
          <label className={s.choice} data-on={on}>
            <span><input type="checkbox" checked={on} disabled={!may}
              onChange={(e) => setOn(e.target.checked)} />{" "}
            <strong>{w("on.label")}</strong></span>
            <span className={s.muted}>{w("on.help")}</span>
          </label>
          <fieldset className={s.form}>
            <legend><strong>{w("dir.title")}</strong></legend>
            {DIRS.map((k) => (
              <label key={k} className={s.choice} data-on={dir === k}>
                <span><input type="radio" name="cal-dir" value={k}
                  checked={dir === k} disabled={!may}
                  onChange={() => setDir(k)} />{" "}
                <strong>{w(`dir.${k}`)}</strong></span>
                <span className={s.muted}>{w(`dir.${k}Help`)}</span>
              </label>))}
          </fieldset>
          {may && <button type="submit"
            className={`${b.btn} ${b.primary}`}>{w("save")}</button>}
          <p className={s.muted}>{c.versions.length === 0
            ? w("noVersion") : w("version", { n: c.versions.length,
              on: c.versions.at(-1)?.on ?? "" })}</p>
        </form>
      </Card>
      <Card as="section" labelledBy="cal-conn" pad="md" container>
        <SectionHeader level={2} id="cal-conn" title={w("conn.title")} />
        <div className={s.cards}>
          <Card variant="flat" pad="md" container>
            <div className={s.body}>
            <strong>{w("conn.demo")}</strong>
            <span className={s.muted}>{w("conn.demoHelp")}</span>
            <span>{keys.length === 0 ? w("conn.none")
              : w("conn.connected", { who: keys.map(name).join(", ") })}
            </span>
            {may && (
              <div className={s.stack}>
                <label>{w("conn.pick")}{" "}
                  <select className={s.select} value={who}
                    onChange={(e) => setWho(e.target.value)}>
                    <option value={COMPANY}>{w("conn.company")}</option>
                    {everyone.map((id) => <option key={id} value={id}>
                      {name(id)}</option>)}
                  </select></label>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => {
                    dispatch({ type: "cal-connect", key: who, by: me,
                      on: asOf, seed: (who === COMPANY ? everyone
                        : [who]).flatMap((id) => demoSeed(id, asOf)) });
                    toast.show(w("conn.done"));
                  }}>{w("conn.button")}</button>
              </div>)}
            {may && keys.map((k) => (
              <button key={k} type="button"
                className={`${b.btn} ${b.secondary}`} onClick={() => {
                  dispatch({ type: "cal-disconnect", key: k, by: me,
                    on: asOf });
                  toast.show(w("conn.gone"));
                }}>{w("conn.disconnect", { who: name(k) })}</button>))}
            </div>
          </Card>
          {(["google", "outlook"] as const).map((k) => (
            // Needs the client's own account to connect: information only.
            <Card key={k} variant="flat" pad="md" informational>
              <div className={s.body}>
              <strong>{w(`conn.${k}`)}</strong>
              <span>{w("conn.notConnected")}</span>
              </div>
            </Card>))}
        </div>
      </Card>
      <Card as="section" labelledBy="cal-sync" pad="md" container>
        <SectionHeader level={2} id="cal-sync" title={w("sync.title")} />
        {may && <button type="button" disabled={!ready}
          className={`${b.btn} ${b.primary}`} onClick={sync}>
          {w("sync.now")}</button>}
        {!ready && <p className={s.muted}>{w("sync.needOn")}</p>}
        <SectionHeader level={3} title={w("demo.title")} />
        <p className={s.muted}>{w("demo.help")}</p>
        {first === undefined ? <Empty compact title={w("demo.none")} />
          : may && (
            <div className={s.stack}>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => change("shift")}>{w("demo.shift")}</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => change("delete")}>{w("demo.delete")}</button>
            </div>)}
      </Card>
      <Card as="section" labelledBy="cal-log" pad="md" container>
        <SectionHeader level={2} id="cal-log" title={w("log.title")} />
        {c.log.length === 0 ? <Empty compact title={w("log.none")} />
          : [...c.log].reverse().map((r, i) => (
            <div key={r.id} className={s.form}>
              <p className={s.counts}><strong>{w("log.run", {
                n: c.log.length - i, on: r.on })}</strong>{": "}
              {w("log.counts", r.counts)}</p>
              <ul className={s.list}>
                {r.items.length === 0 && <li className={s.muted}>
                  {w("sync.nothing")}</li>}
                {r.items.map((it, j) => (
                  <li key={j}>
                    <RowLink className={s.row} onActivate={() => setOpen(it)}
                      label={`${w("log.why")}: ${name(it.personId)}`}>
                      <span><StatusChip tone={KIND_TONE[it.kind]} quiet>
                      {w(KIND[it.kind])}</StatusChip>{" "}
                      {name(it.personId)}{", "}
                      {w("dates", { start: it.start, end: it.end })}</span>
                      <span className={s.muted}>{w("log.why")}</span>
                    </RowLink>
                  </li>))}
              </ul>
            </div>))}
      </Card>
      <Drawer open={open !== null} onClose={() => setOpen(null)}
        title={w("log.whyTitle")}>
        {open !== null && <>
          <p><strong>{w(KIND[open.kind])}</strong>{": "}
            {name(open.personId)}{", "}
            {w("dates", { start: open.start, end: open.end })}</p>
          <p>{open.explain}</p>
          <p className={s.muted}>{w("privacy.body")}</p>
        </>}
      </Drawer>
      <p><a className={`${b.btn} ${b.secondary}`}
        href={hrefOf("calsync", "mine")}>{w("mine.title")}</a></p>
    </div>
  );
}
