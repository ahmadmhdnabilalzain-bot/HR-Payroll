import { useState } from "react";
import { Explainable } from "../components/explain";
import b from "../ui/button.module.css";
import { Amt, AmountInput, parseAmount } from "./bits";
import { cplEx, spendEx } from "./CampaignExplain";
import { Tile } from "./CampaignBits";
import type { CampaignStats } from "./calc";
import type { MktCampaign } from "./model";
import type { Mkt } from "./useMarketing";
import { isDay } from "./util";
import s from "./marketing.module.css";
import c from "./marketing-campaigns.module.css";

/** Spend typed in by a person, and the cost per lead it gives. */
export function CampaignSpend(p: { mkt: Mkt; x: MktCampaign;
  stats: CampaignStats }) {
  const { mkt: m, x, stats: st } = p;
  const { say } = m;
  const rows = m.w.spends.filter((y) => y.campaignId === x.id)
    .sort((a, z) => a.on.localeCompare(z.on) || a.id.localeCompare(z.id));
  const [amount, setAmount] = useState("");
  const [day, setDay] = useState(m.today);
  const [note, setNote] = useState("");
  const [errs, setErrs] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const add = (): void => {
    const n = parseAmount(amount);
    const bad = [n === null || n <= 0 ? say("cmp.s.errAmount") : "",
      isDay(day) ? "" : say("cmp.s.errDay")].filter((e) => e !== "");
    setErrs(bad);
    if (bad.length > 0 || n === null) return;
    m.act({ type: "mkt-spend-add", campaignId: x.id, amount: n,
      spentOn: day, note: note.trim(), by: m.me, on: m.today });
    setAmount("");
    setNote("");
    setStatus(say("cmp.s.added"));
  };
  const sub = m.name(x);
  const total = rows.reduce((a, r) => a + r.amount, 0);
  const noReason = st.captured <= 0 ? say("cmp.cpl.noLead")
    : st.spend <= 0 ? say("cmp.cpl.noSpend") : "";
  return (
    <section className={s.panel} aria-label={say("cmp.s.title")}>
      <h2 className={s.h2}>{say("cmp.s.title")}</h2>
      <p className={s.honest}>{say("cmp.s.what")}</p>
      <ul className={s.tiles}>
        <Tile label={say("cmp.s.total")}>
          <Explainable explanation={spendEx(m, `cmp-${x.id}-spend`, sub,
            rows)}><Amt n={total} /></Explainable></Tile>
        <Tile label={say("cmp.cpl.title")}
          note={st.cpl === null ? noReason : undefined}>
          {st.cpl === null ? say("core.notComputed") : (
            <Explainable explanation={cplEx(m, `cmp-${x.id}-cpl`, sub,
              st.spend, st.captured, st.cpl)}><Amt n={st.cpl} />
            </Explainable>)}</Tile>
      </ul>
      {rows.length === 0 ? <p className={s.muted}>{say("cmp.s.empty")}</p>
        : (
          <ul className={s.list}>
            {rows.map((r) => (
              <li key={r.id} className={s.item}>
                <span className={s.itemMain}>
                  <span>{m.day(r.on)}{r.note === "" ? ""
                    : `: ${r.note}`}</span>
                  <span className={s.when}>{say("cmp.s.by",
                    { name: m.who(r.by) })}</span>
                </span>
                <span className={c.inline}>
                  <Amt n={r.amount} />
                  {m.canManage && (
                    <button type="button" className={`${b.btn} ${b.quiet}`}
                      onClick={() => {
                        m.act({ type: "mkt-spend-remove", id: r.id,
                          by: m.me, on: m.today });
                        setStatus(say("cmp.s.removed"));
                      }}>{say("cmp.s.remove")}</button>)}
                </span>
              </li>))}
          </ul>)}
      {m.canWork && !m.canManage && rows.length > 0 && (
        <p className={s.muted}>{say("cmp.s.removeWhy")}</p>)}
      {m.canWork ? (
        <form className={s.form} noValidate onSubmit={(e) => {
          e.preventDefault(); add(); }}>
          <div className={s.grid2}>
            <AmountInput label={say("cmp.s.amount")} value={amount}
              onChange={setAmount} placeholder="1,250.50" />
            <label className={s.field}>{say("cmp.s.day")}
              <input type="date" value={day}
                onChange={(e) => setDay(e.target.value)} /></label>
          </div>
          <label className={s.field}>{say("cmp.s.note")}
            <input value={note}
              onChange={(e) => setNote(e.target.value)} /></label>
          {errs.length > 0 && <ul className={c.problems} role="alert">
            {errs.map((e) => <li key={e}>{e}</li>)}</ul>}
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.secondary}`}>
              {say("cmp.s.add")}</button>
          </div>
        </form>) : <p className={s.muted}>{say("cmp.s.readOnly")}</p>}
      {status !== "" && <p className={c.status} role="status">{status}</p>}
    </section>
  );
}
