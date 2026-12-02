import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { text, type Explanation } from "../components/explain/types";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import { Err, Page, Tabs } from "./Bits";
import { LIMIT_ROLES, type PosSetup } from "./model";
import { cleanSetup, whyNotSetup } from "./rules";
import type { Pos } from "./usePos";
import { pct, rateSource } from "./vat";
import s from "./pos.module.css";

/** The VAT rule source as an explanation, so it opens in the drawer. */
function rateExplain(pos: Pos): Explanation {
  const { say, today } = pos;
  const r = rateSource(today);
  return { id: "pos-rate", title: say("ex.rateTitle"),
    subject: say("tab.setup"), summary: say("ex.rateSummary"),
    result: { label: say("su.rate"), value: text(r === null ? "-"
      : pct(r.bps)) }, inputs: [{ label: say("su.date"),
      value: text(today), from: say("ex.fromClock") }],
    rules: r === null ? [] : [{ text: say("ex.rateRule", { rate:
      pct(r.bps), pack: r.pack }), status: r.status === "official"
      ? "official" : r.status === "secondary" ? "secondary"
        : "convention", statusLabel: null,
    citation: r.note === "" ? null : `${r.note}. ${r.url}` }],
    steps: [], notComputed: [], scope: say("ex.scope") };
}

/** `#/pos/setup`: discount limits by role, methods, footer, VAT source.
 * Only the General manager changes it; HR reads it. */
export function SetupPage(p: { pos: Pos }) {
  const { pos } = p;
  const { say, w } = pos;
  const [f, setF] = useState<PosSetup>(w.setup);
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState(false);
  const edit = pos.canSetup;
  const r = rateSource(pos.today);
  const num = (v: string): number => /^\d{1,3}$/.test(v.trim())
    ? Number(v.trim()) : -1;
  const setLimit = (role: (typeof LIMIT_ROLES)[number],
    key: "line" | "sale", v: string): void => {
    setF({ ...f, limits: { ...f.limits, [role]: { ...f.limits[role],
      [key]: num(v) } } });
    setSaved(false);
  };
  const save = (): void => {
    const why = whyNotSetup(f);
    if (why !== null) { setErr(say(`why.${why}`)); return; }
    setErr("");
    pos.act({ type: "pos-setup", setup: cleanSetup(f), by: pos.me,
      on: pos.today });
    setSaved(true);
  };
  return (
    <Page title={say("su.title")}>
      <Tabs at="setup" say={say} office={pos.canPrice} />
      <p className={s.muted}>{say(edit ? "su.intro" : "su.readOnly")}</p>
      <Card as="section" pad="md" container>
        <SectionHeader level={2} title={say("su.limits")} />
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr><th>{say("su.role")}</th>
              <th>{say("su.lineMax")}</th><th>{say("su.saleMax")}</th></tr>
            </thead>
            <tbody>
              {LIMIT_ROLES.map((role) => (
                <tr key={role}><td>{say(`role.${role}`)}</td>
                  {(["line", "sale"] as const).map((k) => (
                    <td key={k}>
                      <input value={f.limits[role][k] < 0 ? "" :
                        String(f.limits[role][k])} inputMode="numeric"
                      dir="ltr" readOnly={!edit}
                      aria-label={say(k === "line" ? "su.lineOf" : "su.saleOf",
                        { role: say(`role.${role}`) })}
                      className={s.cellInput}
                      onChange={(e) => setLimit(role, k, e.target.value)} />
                    </td>))}</tr>))}
            </tbody>
          </table>
        </div>
        <p className={s.muted}>{say("su.limitsHelp")}</p>
      </Card>
      <Card as="section" pad="md" container>
        <SectionHeader level={2} title={say("su.methods")} />
        <div className={s.checks}>
          <label className={s.check}>
            <input type="checkbox" checked={f.cash} disabled={!edit}
              onChange={(e) => { setF({ ...f, cash: e.target.checked });
                setSaved(false); }} />{say("pay.cash")}</label>
          <label className={s.check}>
            <input type="checkbox" checked={f.card} disabled={!edit}
              onChange={(e) => { setF({ ...f, card: e.target.checked });
                setSaved(false); }} />{say("su.cardDemo")}</label>
        </div>
      </Card>
      <Card as="section" pad="md" container>
        <SectionHeader level={2} title={say("su.footer")} />
        <div className={s.grid2}>
          <label className={s.field}>{say("su.footerEn")}
            <input value={f.footer} readOnly={!edit}
              onChange={(e) => { setF({ ...f, footer: e.target.value });
                setSaved(false); }} /></label>
          <label className={s.field}>{say("su.footerAr")}
            <input value={f.footerAr} dir="rtl" readOnly={!edit}
              onChange={(e) => { setF({ ...f, footerAr: e.target.value });
                setSaved(false); }} /></label>
        </div>
        <Err text={err} />
        {saved && <p role="status">{say("su.saved")}</p>}
        {edit && <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={save}>{say("su.save")}</button>}
      </Card>
      <Card as="section" pad="md" container>
        <SectionHeader level={2} title={say("su.vat")} />
        <p>
          <Explainable explanation={rateExplain(pos)}>
            <strong>{r === null ? "-" : pct(r.bps)}</strong></Explainable>{" "}
          {r !== null && say("su.vatSource", { note: r.note, pack: r.pack })}
        </p>
        <p className={s.muted}>{say("su.vatNote")}</p>
      </Card>
    </Page>
  );
}
