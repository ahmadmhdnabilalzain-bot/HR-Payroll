import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { LinkItem } from "../ui/RowLink";
import { Amt, Method, Page, Tabs } from "./Bits";
import { PartForm } from "./PartForm";
import { PartPage } from "./PartPage";
import type { Mfg } from "./useMfg";
import { freeQty, onHand, stdUnit } from "./world";
import m2 from "./mfg-master.module.css";
import s from "./mfg.module.css";

/** `#/mfg/parts`, `/new`, `/<id>`, `/<id>/edit`. */
export function PartsPage(p: { st: Mfg; rest: string[] }) {
  const [a, c] = p.rest;
  if (a === "new") return <PartForm st={p.st} id="" />;
  if (a !== undefined && c === "edit") return <PartForm st={p.st} id={a} />;
  if (a !== undefined) return <PartPage st={p.st} id={a} />;
  return <PartList st={p.st} />;
}

function PartList(p: { st: Mfg }) {
  const { st } = p;
  const { say, m } = st;
  const [q, setQ] = useState("");
  const t = q.trim().toLowerCase();
  const rows = m.parts.filter((x) => t === "" ||
    `${x.code} ${x.name} ${x.nameAr}`.toLowerCase().includes(t));
  return (
    <Page title={say("part.title")}>
      <Tabs at="parts" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("part.intro")}</p>
      {st.canWork && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("mfg", "parts", "new")}>{say("part.add")}</a></div>}
      <label className={s.field}>{say("part.search")}
        <input value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {rows.length === 0 && <p className={s.muted}>{say("part.none")}</p>}
      <ul className={s.rows}>
        {rows.map((x) => {
          const href = hrefOf("mfg", "parts", x.id);
          return (
            <LinkItem key={x.id} href={href} className={s.row}>
              <div className={s.rowMain}>
                <a href={href}><strong>{x.code}</strong></a>
                <span>{st.nameOf(x)}</span>
                <span className={m2.chip}>{say(`kind.${x.kind}`)}</span>
                <span className={s.muted}>{say("part.stock", {
                  n: st.num(onHand(m, x.id)), free: st.num(freeQty(m, x.id)),
                  unit: st.unitOf(x.unit) })}</span>
              </div>
              <div className={s.rowSide}><Amt n={stdUnit(m, x.id)} /></div>
            </LinkItem>);
        })}
      </ul>
    </Page>
  );
}
