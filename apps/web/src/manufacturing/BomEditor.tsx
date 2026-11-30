import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { whole } from "./amount";
import { crumb, Method, Page, Tabs } from "./Bits";
import { explode, type BomDef } from "./math/bom";
import type { Bom } from "./model";
import { linesOk, type LineInput } from "./reduce-master";
import type { Host } from "./rules";
import type { Mfg } from "./useMfg";
import { activeBom, partOf } from "./world";
import m2 from "./mfg-master.module.css";
import s from "./mfg.module.css";

interface Row { partId: string; qty: string; scrap: string; alt: string }

/** `#/mfg/boms/<partId>/new`: a new draft version of the BOM. */
export function BomEditor(p: { st: Mfg; partId: string }) {
  const { st } = p;
  const { say, m } = st;
  const toast = useToast();
  const x = partOf(m, p.partId);
  const from = activeBom(m, p.partId) ?? m.boms.filter((v) =>
    v.partId === p.partId).sort((u, w) => w.version - u.version)[0];
  const pickable = m.parts.filter((c) => c.id !== p.partId);
  const [rows, setRows] = useState<Row[]>((from?.lines ?? []).map((l) => ({
    partId: l.partId, qty: String(l.qty), scrap: String(l.scrapBp / 100),
    alt: l.altGroup })));
  const [note, setNote] = useState("");
  if (x === undefined || x.kind === "raw") {
    return <Page title={say("bom.title")}><Tabs at="boms" say={say} />
      <p className={s.muted}>{say("part.gone")}</p></Page>;
  }
  const set = (i: number, k: keyof Row, v: string): void =>
    setRows(rows.map((r, j) => j === i ? { ...r, [k]: v } : r));
  const lines: LineInput[] = rows.map((r) => ({ partId: r.partId,
    qty: whole(r.qty), scrapBp: Math.round(Number(r.scrap) * 100),
    altGroup: r.alt }));
  const ok = linesOk(st.state as unknown as Host, p.partId, lines);
  let loop = false;
  if (ok !== null) {
    // Probe: the new lines stand in for the active version.
    const probe: Bom = { id: "probe", partId: p.partId, version: 9999,
      status: "active", note: "", by: "", on: "", lines: ok.map((l, i) => ({
        id: `p${i}`, ...l })) };
    try {
      explode([...m.boms.filter((v) => !(v.partId === p.partId &&
        v.status === "active")), probe] as BomDef[], p.partId, 1);
    } catch { loop = true; }
  }
  const dup = new Set(rows.map((r) => r.partId)).size !== rows.length &&
    rows.every((r) => r.alt === "");
  const bad = ok === null || loop;
  const save = (): void => {
    if (bad || !st.canWork) return;
    st.act({ type: "mfg-bom-save", partId: p.partId, lines, note,
      by: st.me, on: st.today });
    toast.show(say("bom.saved"));
    navigate("mfg", "boms", p.partId);
  };
  return (
    <Page title={say("bom.newTitle", { code: x.code })}>
      <Tabs at="boms" say={say} />
      <Method say={say} />
      {crumb(st, "bom.back", ["boms", p.partId])}
      <p className={s.muted}>{say("bom.newIntro")}</p>
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        save(); }}>
        {rows.map((r, i) => (
          <div key={i} className={m2.stepRow}>
            <label className={s.field}>{say("bom.part")}
              <select value={r.partId} onChange={(e) =>
                set(i, "partId", e.target.value)}>
                <option value="">{say("bom.choose")}</option>
                {pickable.map((c) => <option key={c.id} value={c.id}>
                  {c.code} {st.nameOf(c)}</option>)}</select></label>
            <label className={s.field}>{say("bom.qty")}
              <input value={r.qty} inputMode="numeric" dir="ltr"
                onChange={(e) => set(i, "qty", e.target.value)} /></label>
            <label className={s.field}>{say("bom.scrapPct")}
              <input value={r.scrap} inputMode="decimal" dir="ltr"
                onChange={(e) => set(i, "scrap", e.target.value)} /></label>
            <label className={s.field}>{say("bom.alt")}
              <input value={r.alt} onChange={(e) =>
                set(i, "alt", e.target.value)} /></label>
            <button type="button" className={`${b.btn} ${b.small}`}
              onClick={() => setRows(rows.filter((_, j) => j !== i))}>
              {say("bom.remove")}</button>
          </div>))}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setRows([...rows, { partId: "", qty: "1",
              scrap: "0", alt: "" }])}>{say("bom.addLine")}</button></div>
        <label className={s.field}>{say("bom.note")}
          <input value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        {loop && <p className={s.error} role="alert">{say("bom.cycle")}</p>}
        {!loop && ok === null && rows.length > 0 && <p className={s.error}
          role="alert">{say("bom.bad")}</p>}
        {dup && <p className={s.muted}>{say("bom.dup")}</p>}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={bad}>{say("bom.saveDraft")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("mfg", "boms", p.partId)}>{say("cmn.cancel")}</a>
        </div>
      </form>
    </Page>
  );
}
