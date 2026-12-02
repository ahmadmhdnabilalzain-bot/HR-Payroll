import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import { modeOf } from "../ledger/sources";
import b from "../ui/button.module.css";
import { Amt, Block, Method, Page, Status, Tabs } from "./Bits";
import { Card } from "../ui/kit";
import { accountLabel, JournalTable } from "./JournalTable";
import { Schedule } from "./Schedule";
import { mayWork } from "./access";
import { accumulatedWhy, disposalWhy, nbvWhy } from "./explain";
import { catName, catOf } from "./model";
import { acquisitionLines, disposalLines } from "./postings";
import { monthlyAmounts } from "./schedule";
import type { Assets } from "./useAssets";
import {
  accumulatedOf,
  assetOf,
  nbvOf,
  postedRuns,
  standingOf,
} from "./world";
import s from "./assets.module.css";

/** `#/assets/<id>`: one asset, its schedule, journals and history. */
export function AssetPage(p: { a: Assets; id: string }) {
  const { a } = p;
  const { say, w } = a;
  const x = assetOf(w, p.id);
  if (x === undefined) {
    return <Page title={say("reg.title")}><Tabs at="register" say={say} />
      <p className={s.muted}>{say("asset.gone")}</p></Page>;
  }
  const st = standingOf(w, x);
  const cat = catOf(x.category);
  const m = monthlyAmounts(x);
  const runs = postedRuns(w).filter((r) => r.lines.some((l) =>
    l.assetId === x.id));
  const work = mayWork(a.seat);
  const d = x.disposal;
  return (
    <Page title={`${x.tag} ${x.description}`}>
      <Tabs at="register" say={say} />
      <p className={s.muted}><a href={hrefOf("assets", "register")}>
        {say("asset.back")}</a></p>
      <div className={s.actions}>
        <Status state={st} word={say(`sf.${st}`)} />
        {x.seeded && <span className={s.muted}>
          {say("reg.broughtForward")}</span>}
      </div>
      <Method say={say} />
      <Card container pad="md"><ul className={s.where}>
        <li><strong>{say("form.category")}</strong>
          {catName(x.category, a.lang)}, {accountLabel(cat.cost, a.lang)}
          ; {accountLabel(cat.acc, a.lang)}</li>
        <li><strong>{say("form.acquired")}</strong>{a.day(x.acquired)}</li>
        <li><strong>{say("asset.cost")}</strong><Amt n={x.cost} /></li>
        <li><strong>{say("asset.residual")}</strong><Amt n={x.residual} />
        </li>
        <li><strong>{say("form.life")}</strong>
          {say("asset.months", { n: x.life })}</li>
        <li><strong>{say("asset.monthly")}</strong><Amt n={m.each} />
          {m.last !== m.each && <span className={s.muted}>
            {say("asset.finalMonth")} <Amt n={m.last} /></span>}</li>
        <li><strong>{say("form.location")}</strong>{x.location || "-"}</li>
        <li><strong>{say("form.supplier")}</strong>{x.supplier || "-"}</li>
        <li><strong>{say("asset.addedBy")}</strong>{a.who(x.by)}, {a.day(
          x.on)}</li>
        {x.seeded && <li><strong>{say("asset.opening")}</strong>
          <Amt n={x.opening} />
          <span className={s.muted}>{say("asset.openingNote")}</span></li>}
        <li><strong>{say("asset.acc")}</strong>
          <Explainable explanation={accumulatedWhy(say, w, x)}>
            <Amt n={accumulatedOf(w, x)} /></Explainable></li>
        {d === null && <li><strong>{say("asset.nbv")}</strong>
          <Explainable explanation={nbvWhy(say, w, x)}>
            <Amt n={nbvOf(w, x)} /></Explainable></li>}
      </ul></Card>
      {d !== null && (
        <Block title={say("asset.disposed")} container>
          <ul className={s.where}>
            <li><strong>{say("disp.date")}</strong>{a.day(d.date)}</li>
            <li><strong>{say("disp.method")}</strong>
              {say(`method.${d.method}`)}</li>
            <li><strong>{say("disp.proceeds")}</strong>
              <Amt n={d.proceeds} /></li>
            <li><strong>{say(d.result >= 0 ? "disp.gain" : "disp.loss")}
            </strong><Explainable explanation={disposalWhy(say, x)}>
              <Amt n={Math.abs(d.result)} /></Explainable></li>
            <li><strong>{say("disp.by")}</strong>{a.who(d.by)}</li>
          </ul>
        </Block>)}
      {d === null && work && (
        <div className={s.actions}>
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("assets", x.id, "edit")}>{say("act.edit")}</a>
          {x.seeded
            ? <span className={s.muted}>{say("why.seeded")}</span>
            : <a className={`${b.btn} ${b.primary}`}
              href={hrefOf("assets", x.id, "dispose")}>
              {say("act.dispose")}</a>}
        </div>)}
      <Block title={say("asset.schedule")} informational>
        <p className={s.muted}>{say("asset.scheduleNote")}</p>
        <Schedule a={a} asset={x} />
      </Block>
      <Block title={say("asset.journals")} container>
        {x.seeded ? <p className={s.muted}>{say("asset.noAcq")}</p> : (
          <JournalTable a={a} id={`auto:assets:acq:${x.id}`}
            title={say("asset.acqJournal")} lines={acquisitionLines(x)} />)}
        {x.seeded || <p className={s.muted}>{say("asset.matchNote")}</p>}
        {runs.map((r) => (
          <p key={r.id} className={s.muted}>
            <a href={hrefOf("assets", "run", r.id)}>{say("asset.inRun",
              { month: a.month(r.month) })}</a></p>))}
      </Block>
      {d !== null && (
        <JournalTable a={a} id={`auto:assets:disp:${x.id}`}
          title={say("asset.dispJournal")}
          lines={disposalLines(x, modeOf())} />)}
      <Block title={say("asset.history")} informational>
        <ul className={s.where}>
          <li>{say("hist.added", { who: a.who(x.by), day: a.day(x.on) })}</li>
          {runs.map((r) => <li key={r.id}>{say("hist.run", {
            month: a.month(r.month), who: a.who(r.decidedBy) })}</li>)}
          {d !== null && <li>{say("hist.disposed", { who: a.who(d.by),
            day: a.day(d.date) })}</li>}
        </ul>
        {runs.length > 0 && <p className={s.muted}>{say("asset.reverseNote")}
        </p>}
      </Block>
    </Page>
  );
}
