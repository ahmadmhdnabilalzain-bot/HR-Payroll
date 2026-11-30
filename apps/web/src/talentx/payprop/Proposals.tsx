import { fils } from "@payroll/engine";
import { useState } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { downloadText } from "../../lib/download";
import { Button } from "../../ui/Button";
import { Drawer } from "../../ui/Drawer";
import { amountsHidden } from "../../ui/mask";
import { Money } from "../../ui/Money";
import { PageHead, StatusPill } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { CyclePick } from "./CyclePick";
import { proposalCsv } from "./csv";
import { percentText } from "./model";
import { Panel, PoolWorking, TONE } from "./Panel";
import { board } from "./source";
import s from "./payprop.module.css";
import { sayIn, type WordKey } from "./words";
import { useCycle, useStamp } from "./use";

/**
 * `#/talent-payprop/proposals`: the proposals of one appraisal cycle
 * with the pool bar; each row opens a drawer with the working, the
 * chain and the steps. HR and the General manager only.
 */
export function Proposals() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const say = sayIn(lang);
  const stamp = useStamp();
  const { choices, cycleId, setCycle } = useCycle();
  const [open, setOpen] = useState<string | null>(null);
  const [pool, setPool] = useState(false);
  const b = board(data, state, cycleId);
  const shown = b.rows.find((r) => r.key === open);
  const pct = b.pool > 0n ? Number(b.used * 100n / b.pool) : 0;
  const csv = (): void => downloadText(`pay-proposals-${cycleId}.csv`,
    proposalCsv(b.rows, amountsHidden(state)), "text/csv;charset=utf-8");
  return (
    <div className={t.page}>
      <PageHead title={say("title")} lede={say("lede")} />
      <div className={s.bits}>
        <CyclePick choices={choices} value={cycleId} onChange={setCycle} />
        <Button variant="secondary" onClick={csv}>CSV</Button>
      </div>
      <div className={s.bar}>
        <strong className={s.strong}>{say("budget")}</strong>
        <div className={s.track} role="img" aria-label={say("poolBar", {
          used: `${pct}%`, pool: "100%" })}>
          <div className={b.over ? s.fillOver : s.fill}
            style={{ inlineSize: `${Math.min(100, pct)}%` }} />
        </div>
        <span className={s.bits}>
          <Money value={fils(b.used)} size="sm" /><span>/</span>
          <Money value={fils(b.pool)} size="sm" />
          {b.over && <span className={s.flag}>{say("overPool")}</span>}
        </span>
        {b.seeded && <p className={s.note}>{say("poolSeed")}</p>}
        <div className={s.bits}>
          <Button variant="secondary" onClick={() => setPool(true)}>
            {say("poolExplain")}</Button>
        </div>
      </div>
      {b.rows.length === 0 ? <p className={s.note}>{say("none")}</p> : (
        <ul className={s.list} aria-label={say("title")}>
          {b.rows.map((r) => (
            <li key={r.key} className={s.row}>
              <div className={s.who}>
                <strong className={s.strong}>{r.who.name}</strong>
                <span className={s.muted}>{say("rating")} {r.who.rating}
                </span>
              </div>
              <div className={s.figs}>
                <div className={s.fig}><span className={s.muted}>
                  {say("basic")}</span>
                <Money value={fils(r.basic)} size="sm" /></div>
                <div className={s.fig}><span className={s.muted}>
                  {say("percent")}</span><span>{percentText(r.bp)}</span>
                </div>
                <div className={s.fig}><span className={s.muted}>
                  {say("newBasic")}</span>
                <Money value={fils(r.newBasic)} size="sm" /></div>
                <div className={s.fig}><span className={s.muted}>
                  {say("diff")}</span>
                <Money value={fils(r.increment)} size="sm" signed /></div>
              </div>
              <div className={s.bits}>
                <StatusPill tone={TONE[r.status]}>
                  {say(`st.${r.status}` as WordKey)}</StatusPill>
                {r.over && <span className={s.flag}>{say("overPool")}</span>}
                <Button variant="secondary" onClick={() => setOpen(r.key)}
                  aria-label={`${say("explain")}: ${r.who.name}`}>
                  {say("explain")}</Button>
              </div>
            </li>))}
        </ul>)}
      <Drawer open={shown !== undefined} onClose={() => setOpen(null)}
        title={shown?.who.name ?? say("title")} lede={say("explain")}>
        {shown !== undefined && <Panel row={shown} board={b}
          cycleId={cycleId} stamp={stamp} />}
      </Drawer>
      <Drawer open={pool} onClose={() => setPool(false)}
        title={say("poolExplain")}>
        <PoolWorking board={b} name={(id) => id} />
      </Drawer>
    </div>
  );
}

