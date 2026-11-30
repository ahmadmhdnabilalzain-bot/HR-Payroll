import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { LinkItem } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { Amt, crumb, Method, Page, Tabs } from "./Bits";
import { BomEditor } from "./BomEditor";
import { explode, leafTotals, whereUsed, type BomDef } from "./math/bom";
import type { Bom } from "./model";
import type { Mfg } from "./useMfg";
import { activeBom, orderOf, partOf, standards, total4 } from "./world";
import m2 from "./mfg-master.module.css";
import s from "./mfg.module.css";

/** `#/mfg/boms`, `/<partId>`, `/<partId>/new`. */
export function BomsPage(p: { st: Mfg; rest: string[] }) {
  const [a, c] = p.rest;
  if (a !== undefined && c === "new") {
    return <BomEditor st={p.st} partId={a} />;
  }
  if (a !== undefined) return <BomPart st={p.st} partId={a} />;
  return <BomList st={p.st} />;
}

function BomList(p: { st: Mfg }) {
  const { st } = p;
  const { say, m } = st;
  const made = m.parts.filter((x) => x.kind !== "raw");
  return (
    <Page title={say("bom.title")}>
      <Tabs at="boms" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("bom.intro")}</p>
      {made.length === 0 && <p className={s.muted}>{say("bom.none")}</p>}
      <ul className={s.rows}>
        {made.map((x) => {
          const href = hrefOf("mfg", "boms", x.id);
          const act = activeBom(m, x.id);
          return (
            <LinkItem key={x.id} href={href} className={s.row}>
              <div className={s.rowMain}>
                <a href={href}><strong>{x.code}</strong></a>
                <span>{st.nameOf(x)}</span>
                <span className={s.muted}>{act === null ? say("bom.noActive")
                  : say("bom.activeV", { v: act.version,
                    n: act.lines.length })}</span>
              </div>
            </LinkItem>);
        })}
      </ul>
    </Page>
  );
}

function BomPart(p: { st: Mfg; partId: string }) {
  const { st } = p;
  const { say, m } = st;
  const toast = useToast();
  const x = partOf(m, p.partId);
  const vs = m.boms.filter((v) => v.partId === p.partId)
    .sort((u, w) => w.version - u.version);
  const [pick, setPick] = useState("");
  const [qty, setQty] = useState("10");
  if (x === undefined || x.kind === "raw") {
    return <Page title={say("bom.title")}><Tabs at="boms" say={say} />
      <p className={s.muted}>{say("part.gone")}</p></Page>;
  }
  const shown: Bom | undefined = vs.find((v) => v.id === pick) ??
    vs.find((v) => v.status === "active") ?? vs[0];
  const q = /^\d{1,6}$/.test(qty.trim()) && Number(qty) > 0
    ? Number(qty) : 0;
  let rows: ReturnType<typeof explode> = [];
  let err = "";
  if (q > 0 && activeBom(m, x.id) !== null) {
    try { rows = explode(m.boms as BomDef[], x.id, q); } catch (e) {
      err = e instanceof Error ? e.message : "?";
    }
  }
  const leaves = [...leafTotals(rows)];
  const std = standards(m);
  const used = whereUsed(m.boms as BomDef[], x.id);
  const busy = (id: string): boolean => m.orders.some((o) =>
    o.bomId === id && (o.state === "released" || o.state === "inprogress"));
  const line = (partId: string): string => {
    const c = partOf(m, partId);
    return c === undefined ? partId : `${c.code} ${st.nameOf(c)}`;
  };
  void orderOf;
  return (
    <Page title={`${x.code} ${st.nameOf(x)}`}>
      <Tabs at="boms" say={say} />
      <Method say={say} />
      {crumb(st, "bom.back", ["boms"])}
      {st.canWork && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("mfg", "boms", x.id, "new")}>{say("bom.newVersion")}
        </a></div>}
      <h2 className={s.h2}>{say("bom.versions")}</h2>
      {vs.length === 0 && <p className={s.muted}>{say("bom.noVersions")}</p>}
      <ul className={s.rows}>
        {vs.map((v) => (
          <li key={v.id} className={s.row}>
            <div className={s.rowMain}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                aria-pressed={shown?.id === v.id}
                onClick={() => setPick(v.id)}>
                {say("bom.ver", { v: v.version })}</button>
              <span className={m2.chip} data-on={v.status === "active"}>
                {say(`bomst.${v.status}`)}</span>
              <span className={s.muted}>{v.note}</span>
            </div>
            {st.canWork && <div className={s.rowActions}>
              {v.status !== "active" && v.status !== "retired" &&
                <button type="button" className={`${b.btn} ${b.small}`}
                  onClick={() => { st.act({ type: "mfg-bom-activate",
                    id: v.id, by: st.me });
                  toast.show(say("bom.activated")); }}>
                  {say("bom.activate")}</button>}
              {v.status !== "retired" && !busy(v.id) &&
                <button type="button" className={`${b.btn} ${b.small}`}
                  onClick={() => { st.act({ type: "mfg-bom-retire",
                    id: v.id, by: st.me });
                  toast.show(say("bom.retired")); }}>
                  {say("bom.retire")}</button>}
            </div>}
          </li>))}
      </ul>
      {shown !== undefined && <>
        <h2 className={s.h2}>{say("bom.lines", { v: shown.version })}</h2>
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr><th>{say("bom.part")}</th>
              <th className={s.num}>{say("bom.qty")}</th>
              <th className={s.num}>{say("bom.scrap")}</th>
              <th>{say("bom.alt")}</th></tr></thead>
            <tbody>{shown.lines.map((l) => (
              <tr key={l.id}><td><a href={hrefOf("mfg", "parts", l.partId)}>
                {line(l.partId)}</a></td>
              <td className={s.num}>{st.num(l.qty)}</td>
              <td className={s.num}>{st.pct(l.scrapBp)}</td>
              <td>{l.altGroup === "" ? "-" : l.altGroup}</td></tr>))}
            </tbody></table></div>
        <p className={s.muted}>{say("bom.altNote")}</p>
      </>}
      <h2 className={s.h2}>{say("bom.explode")}</h2>
      <label className={s.field}>{say("bom.explodeQty")}
        <input value={qty} inputMode="numeric" dir="ltr"
          onChange={(e) => setQty(e.target.value)} /></label>
      {activeBom(m, x.id) === null && <p className={s.muted}>
        {say("bom.noActive")}</p>}
      {err !== "" && <p className={s.error} role="alert">
        {say("bom.cycle")}</p>}
      {rows.length > 0 && <>
        <ul className={s.rows}>
          {rows.map((r, i) => (
            <li key={`${r.partId}-${i}`} className={s.row}>
              <div className={s.rowMain}
                style={{ paddingInlineStart: `${(r.level - 1) * 16}px` }}>
                <a href={hrefOf("mfg", "parts", r.partId)}>
                  {line(r.partId)}</a>
                <span className={s.muted}>{say("bom.need",
                  { n: st.num(r.qty), l: r.level })}</span></div>
            </li>))}
        </ul>
        <h3 className={s.h2}>{say("bom.buy")}</h3>
        <ul className={s.rows}>
          {leaves.map(([id, n]) => {
            const u = std.get(id);
            return (
              <li key={id} className={s.row}>
                <div className={s.rowMain}>{line(id)}
                  <span className={s.muted}>{st.num(n)}</span></div>
                <div className={s.rowSide}>
                  <Amt n={u === undefined ? 0 : total4(u) * n} /></div>
              </li>);
          })}
        </ul></>}
      <h2 className={s.h2}>{say("part.used")}</h2>
      {used.length === 0 && <p className={s.muted}>{say("part.usedNone")}
      </p>}
      <ul className={s.rows}>
        {used.map((u) => (
          <LinkItem key={u.bomId} className={s.row}
            href={hrefOf("mfg", "boms", u.parentId)}>
            <div className={s.rowMain}>
              <a href={hrefOf("mfg", "boms", u.parentId)}>
                {line(u.parentId)}</a></div>
          </LinkItem>))}
      </ul>
    </Page>
  );
}
