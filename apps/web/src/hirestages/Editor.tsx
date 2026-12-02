import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { useLocale } from "../i18n/LocaleProvider";
import type { ViewProps } from "../kernel/ui";
import { HirePlusGate } from "../hireplus/Gate";
import { Outside } from "../shell/Outside";
import { Button } from "../ui/Button";
import { Card, IconChip, KitIcon, SectionHeader } from "../ui/kit";
import { ChevronRight, ListChecks } from "../ui/kit/icons";
import { PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import css from "./Stages.module.css";
import { stageSeat, type StageSeat } from "./access";
import {
  canUndo,
  setsOf,
  type Pair,
  type Stage,
  type StageEntry,
  type StageOp,
} from "./model";
import { StageRow, AddStage } from "./StageRow";
import { occupancyOf } from "./view";
import { DECIDER_OF_OWNER } from "./seed";
import { DEFAULT_STAGE, fill, pick, W } from "./words";

/** `#/hire-stages` (the roles), `#/hire-stages/<jobKey>` (one role's
 * stages). HR edits, the General manager reads, the rest see the standard
 * outside page. The whole screen is off while the switch is off. */
export function StagesView(p: ViewProps) {
  return (
    <HirePlusGate id="stages">
      <Body rest={p.rest} />
    </HirePlusGate>
  );
}

function Body({ rest }: { rest: string[] }) {
  const { data, state } = useDemo();
  const seat = stageSeat(state.role, state.readOnly);
  if (seat === null) return <Outside />;
  const [jobKey] = rest;
  if (jobKey === undefined || jobKey === "") {
    return <RoleList />;
  }
  const role = data.hiring.roles().find((r) => r.jobKey === jobKey);
  if (role === undefined) return <Outside missing />;
  return <RoleStages jobKey={jobKey} title={role.title} seat={seat} />;
}

function RoleList() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const sets = setsOf(state.stageLog);
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.roles, lang)} />
      <Card container pad="none">
        <ul className={css.list}>
          {data.hiring.roles().map((r) => {
            const set = sets[r.jobKey];
            return (
              <li key={r.jobKey} className={css.listRow}>
                <IconChip icon={ListChecks} tone="accent" size={36} />
                <span className={css.rowText}>
                  <a className={css.rowLink}
                    href={hrefOf("hire-stages", r.jobKey)}>{r.title}</a>
                  <span className={css.meta}>{set === undefined
                    ? pick(W.defaultLine, lang)
                    : fill(pick(W.customLine, lang), { n: set.length })}
                  </span>
                </span>
                <KitIcon icon={ChevronRight} size={16} flip />
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

function RoleStages(p: { jobKey: string; title: string;
  seat: StageSeat }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const stages = setsOf(state.stageLog)[p.jobKey] ?? null;
  const hr = p.seat === "edit";
  const comps = data.recruiting.competencies(p.jobKey);
  const act = (op: StageOp): void => {
    dispatch({ type: "stages-edit", key: p.jobKey, op,
      by: personFor(data, state.role), role: state.role,
      on: data.hiring.asOf });
  };
  const occ = occupancyOf(data, state, p.jobKey, stages ?? []);
  return (
    <div className={t.page}>
      <PageHead title={p.title} lede={pick(W.lede, lang)} back={{
        label: pick(W.allRoles, lang), href: hrefOf("hire-stages") }} />
      {!hr && (
        <Card variant="tinted" tone="info" pad="sm" informational>
          <p className={css.note}>{pick(W.readOnly, lang)}</p>
        </Card>
      )}
      {stages === null ? (
        <Card container pad="md">
          <div className={css.stack}>
            <p>{pick(W.defaultLine, lang)}</p>
            <p className={css.quiet}>{pick(W.startLede, lang)}</p>
            {hr && (
              <div className={css.actions}>
                <Button variant="primary"
                  onClick={() => act({ k: "start", seed: seedOf(data) })}>
                  {pick(W.start, lang)}</Button>
              </div>
            )}
          </div>
        </Card>
      ) : (
        <>
          <Card container pad="none">
            <ol className={css.list} aria-label={p.title}>
              {stages.map((st, i) => (
                <StageRow key={st.id} st={st} stages={stages} i={i}
                  occupied={occ[st.id] ?? 0} hr={hr} comps={comps}
                  act={act} />
              ))}
            </ol>
          </Card>
          {hr && <AddStage stages={stages} act={act} />}
        </>
      )}
      <ChangeLog jobKey={p.jobKey} hr={hr} />
    </div>
  );
}

/** The five default stages, as a new set starts from them. */
function seedOf(d: DemoData): Stage[] {
  return ["applied", "screening", "interview", "offer", "hired"].map(
    (id): Stage => {
      const rule = d.recruiting.stageRules.find((r) => r.stage === id);
      return { id, label: DEFAULT_STAGE[id] ?? { en: id, ar: id },
        owner: rule?.ownerText ?? "",
        decider: DECIDER_OF_OWNER[rule?.owner ?? "hr"] ?? "hr",
        scorecard: [] };
    });
}

function ChangeLog(p: { jobKey: string; hr: boolean }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const rows = state.stageLog.filter((e) => e.key === p.jobKey)
    .slice(-10).reverse();
  return (
    <Card container as="section" labelledBy="stage-log-h" pad="none">
      <div className={css.head}>
        <SectionHeader level={2} id="stage-log-h" title={pick(W.log,
          lang)} />
      </div>
      {rows.length === 0 ? (
        <div className={css.body}><p className={css.quiet}>{pick(W.none,
          lang)}</p></div>
      ) : (
        <ul className={css.list}>{rows.map((e) => (
          <li key={e.id} className={css.logRow}>
            <span className={css.rowText}>{logLine(data, e, lang)}</span>
            {p.hr && !e.undone && canUndo(e, state.stageLog) && (
              <Button variant="quiet"
                onClick={() => dispatch({ type: "stages-undo", id: e.id,
                  by: personFor(data, state.role), role: state.role,
                  on: data.hiring.asOf })}>{pick(W.undo, lang)}</Button>
            )}
          </li>))}</ul>
      )}
    </Card>
  );
}

function logLine(d: DemoData, e: StageEntry, lang: Lang): string {
  const who = d.employee(e.by).name[lang];
  const text = pick(OP_TEXT[e.op.k], lang);
  const day = formatDate(e.on.slice(0, 10), lang);
  return `${day} · ${who} · ${text}${e.undone
    ? ` (${pick(W.undone, lang)})` : ""}`;
}

const OP_TEXT: Record<StageOp["k"], Pair> = {
  start: W.opStart, add: W.opAdd, rename: W.opRename, owner: W.opOwner,
  scorecard: W.opScore, move: W.opMove, remove: W.opRemove,
  place: W.opPlace,
};
