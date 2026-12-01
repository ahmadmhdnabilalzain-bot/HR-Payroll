import { useState } from "react";
import type { CandidateStage } from "../demo/data/moves-types";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import b from "../ui/button.module.css";
import {
  Avatar, Card, SectionHeader, StatusChip,
} from "../ui/kit";
import { PageHead, Sheet } from "../ui/templates";
import { rightsFor } from "./access";
import { candScore, FORWARD, STAGE_KEY, stageAge } from "./cand";
import { candViews, isClosed, type CandView } from "./log";
import { hubHref, screenHref } from "./nav";
import { AddCandidate } from "./panels/AddCandidate";
import { reqByKey } from "./reqs";
import { scoreText } from "./score";
import { useRec } from "./useRec";
import h from "./hiring-pages.module.css";
import s from "./recruiting.module.css";

const COLS: CandidateStage[] = ["applied", "screening", "interview",
  "offer", "hired"];

/**
 * The pipeline board: a column for each stage, the person who owns the
 * stage, the days in it against the target, and the weighted score with
 * its basis when the order is by score. Buttons move a candidate
 * forward (drag does the same); a person decides, so nothing moves by
 * itself and "Not taken forward" opens the decision with its reason.
 */
export function Board(p: { reqKey?: string | undefined }) {
  const { t } = useLocale();
  const rec = useRec();
  const { data, state } = rec;
  const [byScore, setByScore] = useState(false);
  const [adding, setAdding] = useState(false);
  const [over, setOver] = useState<CandidateStage | null>(null);
  const all = candViews(data, state).filter((c) =>
    rightsFor(data, state, c).open && (p.reqKey === undefined ||
      c.requisitionId === p.reqKey));
  const hr = state.role === "hr";
  const sees = state.role !== "manager" || all.some((c) =>
    rightsFor(data, state, c).why === "Hiring manager");
  const scoreOf = (c: CandView): number => candScore(data, state, c)
    .score ?? -1;
  const order = (xs: CandView[]): CandView[] => [...xs].sort((a, c) =>
    byScore ? scoreOf(c) - scoreOf(a) || a.appliedIso.localeCompare(
      c.appliedIso) : a.appliedIso.localeCompare(c.appliedIso));
  const move = (c: CandView, to: CandidateStage): void => {
    const key = `stage:${c.id}`;
    rec.run({ kind: "stage", candId: c.id, from: c.stageNow, to,
      reason: "Moved on by the recruiter", couple: { key, set: { value: to,
        from: c.stageNow, by: rec.me, role: rec.role, on: rec.on },
      before: state.moveSteps[key] ?? null } },
    `${c.name}: ${t(STAGE_KEY[to])}.`);
  };
  const drop = (to: CandidateStage, id: string): void => {
    const c = all.find((x) => x.id === id);
    if (c !== undefined && hr && FORWARD[c.stageNow] === to) move(c, to);
    setOver(null);
  };
  const closed = all.filter((c) => c.stageNow === "rejected" ||
    c.stageNow === "withdrawn");
  const chosen = p.reqKey === undefined ? null : reqByKey(data, state,
    p.reqKey);
  return (
    <section className={s.page} aria-labelledby="board-h">
      <PageHead id="board-h" title={chosen === null
        ? t("swRecruiting.boardTitle")
        : t("swRecruiting.boardTitleFor", { title: chosen.title })}
      lede={t("swRecruiting.boardLede")}
      back={{ label: t("swRecruiting.boardBack"), href: hubHref() }}
      actions={hr ? <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => setAdding(true)}>{t("swRecruiting.boardAdd")}
      </button> : null} />
      <div className={s.row}>
        {chosen !== null && <a className={`${b.btn} ${b.quiet}`}
          href={screenHref("board")}>{t(
            "swRecruiting.boardAllPositions")}</a>}
        {sees && (
          <label><input type="checkbox" checked={byScore} onChange={(e) =>
            setByScore(e.target.checked)} /> {t(
            "swRecruiting.boardOrderByScore")}</label>
        )}
      </div>
      <div className={h.grid}>
        {byScore && (
          <Card as="div" variant="flat" pad="sm" className={h.full}>
            <p className={s.quiet}>{t("swRecruiting.boardScoreNote")}</p>
          </Card>
        )}
        <Card as="div" pad="sm" className={h.full}>
          <div className={h.boardScroll}>
            {COLS.map((stage) => {
              const rule = data.recruiting.stageRules.find((r) =>
                r.stage === stage)!;
              const here = order(all.filter((c) => c.stageNow === stage));
              const id = `board-col-${stage}`;
              return (
                <div key={stage} className={h.col} data-over={over === stage}
                  role="group" aria-label={`${rule.label}, ${here.length}`}
                  onDragOver={(e) => { if (hr) { e.preventDefault();
                    setOver(stage); } }} onDragLeave={() => setOver(null)}
                  onDrop={(e) => drop(stage, e.dataTransfer.getData(
                    "text/plain"))}>
                  <Card as="section" labelledBy={id} variant="tinted" pad="sm"
                    className={h.colCard}>
                    <SectionHeader id={id} level={3} title={rule.label}
                      count={here.length} />
                    <span className={s.colMeta}>{rule.ownerText}{rule.days > 0
                      ? t("swRecruiting.boardTarget", { days: rule.days })
                      : ""}</span>
                    {here.map((c) => (
                      <Tile key={c.id} c={c} byScore={byScore} sees={sees}
                        hr={hr} onMove={move} />))}
                    {here.length === 0 && <span className={s.quiet}>{t(
                      "swRecruiting.boardNobody")}</span>}
                  </Card>
                </div>
              );
            })}
          </div>
        </Card>
        {closed.length > 0 && (
          <Card as="section" labelledBy="board-closed" pad="md"
            className={h.full}>
            <SectionHeader id="board-closed" title={t(
              "swRecruiting.boardClosed", { n: closed.length })} />
            <ul className={h.list}>
              {closed.map((c) => (
                <li key={c.id} className={h.listRow}>
                  <Avatar id={c.id} name={c.name} size={32} />
                  <a className={h.rowLink} href={itemHref("rec-candidate",
                    c.id)}>{c.name}</a>
                  <StatusChip tone="neutral" quiet>{t(STAGE_KEY[
                    c.stageNow])}</StatusChip>
                </li>))}
            </ul>
          </Card>
        )}
      </div>
      <Sheet open={adding} title={t("swRecruiting.boardAdd")}
        onClose={() => setAdding(false)}>
        <AddCandidate {...(p.reqKey === undefined ? {}
          : { reqKey: p.reqKey })} onDone={() => setAdding(false)} />
      </Sheet>
    </section>
  );
}

function Tile(p: { c: CandView; byScore: boolean; sees: boolean;
  hr: boolean; onMove(c: CandView, to: CandidateStage): void }) {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const { c } = p;
  const age = stageAge(data, c);
  const next = FORWARD[c.stageNow];
  const score = p.sees ? candScore(data, state, c) : null;
  const req = reqByKey(data, state, c.requisitionId);
  return (
    <div className={h.drag} draggable={p.hr && next !== undefined}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}>
      <Card as="div" variant="flat" pad="sm">
        <div className={h.tileHead}>
          <Avatar id={c.id} name={c.name} size={32} />
          <a className={h.tileName} href={itemHref("rec-candidate", c.id)}>
            {c.name}</a>
        </div>
        <div className={h.tileBody}>
          <span className={s.quiet}>{req?.title ?? ""}{c.source ===
            "Referral" ? t("swRecruiting.boardReferral") : ""}</span>
          {c.stageNow !== "hired" && (age.late ? (
            <StatusChip tone="critical" quiet>{t(
              "swRecruiting.boardInStageLate", { count: age.days })}
            </StatusChip>) : (
            <span className={s.quiet}>{t("swRecruiting.boardInStage",
              { count: age.days })}</span>))}
          {score !== null && (p.byScore || score.score !== null) && (
            <span className={s.quiet}>{t("swRecruiting.boardScore", {
              score: scoreText(score), count: score.cards })}</span>)}
        </div>
        {p.hr && !isClosed(c) && (
          <div className={s.row}>
            {next !== undefined && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => p.onMove(c, next)}>{t(
                  "swRecruiting.boardMoveTo", { stage: t(STAGE_KEY[next]) })}
                <span className="visually-hidden">,
                  {" "}{c.name}</span></button>)}
            {c.stageNow === "interview" && (
              <a className={`${b.btn} ${b.secondary}`} href={itemHref(
                "rec-candidate", c.id)}>{t(
                "swRecruiting.boardOfferOrDecide")}</a>)}
          </div>
        )}
      </Card>
    </div>
  );
}
