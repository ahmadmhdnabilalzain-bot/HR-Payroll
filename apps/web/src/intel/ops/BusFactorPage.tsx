import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { mayAct } from "./access";
import { bookedDone, risksOf, visibleRisks, type CapKind, type Risk }
  from "./busfactor";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import { Card } from "../../ui/kit";
import { Basis, Page, Pill, Strip, useAct, useOps } from "./ui";
import s from "./ops.module.css";

const KINDS: readonly { id: CapKind | "all"; label: MessageKey }[] = [
  { id: "all", label: "swIntelOps.bfKindAll" },
  { id: "approval", label: "swIntelOps.bfKindApproval" },
  { id: "access", label: "swIntelOps.bfKindAccess" },
  { id: "skill", label: "swIntelOps.bfKindSkill" },
  { id: "project", label: "swIntelOps.bfKindProject" },
  { id: "role", label: "swIntelOps.bfKindRole" }];

const LEVEL: Record<Risk["level"], MessageKey> = {
  uncovered: "swIntelOps.bfLevelNone", single: "swIntelOps.bfLevelSingle",
  thin: "swIntelOps.bfLevelThin" };

/**
 * `#/intel/bus-factor`: who alone holds a skill, an approval or a
 * system right. Each row says what was read; the plan is a proposal
 * that becomes a task for the person named only when someone books it.
 */
export function BusFactorPage() {
  const c = useOps();
  const act = useAct();
  const { t } = useLocale();
  const [kind, setKind] = useState<CapKind | "all">("all");
  // Single-holder roles are many; they have their own tab, not "All".
  const every = visibleRisks(c, risksOf(c));
  const all = every.filter((r) => r.kind !== "role");
  const rows = kind === "role" ? every.filter((r) => r.kind === "role")
    : all.filter((r) => kind === "all" || r.kind === kind);
  const open = all.filter((r) => r.state === "open");
  const can = mayAct(c.viewer);
  return (
    <Page id="intel-bus" title={t("swIntelOps.bfTitle")}
      lede={t("swIntelOps.bfLede")}>
      <Strip items={[[t("swIntelOps.bfStripOneOrNone"), all.filter((r) =>
        r.level !== "thin").length], [t("swIntelOps.bfLevelThin"),
      all.filter((r) => r.level === "thin").length],
      [t("swIntelOps.bfStripBooked"), all.filter((r) =>
        r.state === "booked").length], [t("swIntelOps.bfStripWaiting"),
      open.length]]} />
      <div className={s.actions} role="group"
        aria-label={t("swIntelOps.bfShow")}>
        {KINDS.map((k) => (
          <button key={k.id} type="button" aria-pressed={kind === k.id}
            className={`${b.btn} ${kind === k.id ? b.primary
              : b.secondary}`} onClick={() => setKind(k.id)}>
            {t(k.label)}</button>))}
      </div>
      <ul className={s.list} aria-label={t("swIntelOps.bfListLabel")}>
        {rows.map((r) => (
          <Row key={r.id} r={r} can={can} done={bookedDone(c, r)}
            name={c.name}
            onBook={() => r.proposal !== null && act.book({
              title: r.proposal.title, assigneeId: r.proposal.successorId,
              dueDate: r.proposal.dueDate, note: r.proposal.note },
            (taskId) => ({ kind: "bf-book", capId: r.id,
              successorId: r.proposal!.successorId, taskId }),
            t("swIntelOps.bfBookedToast"))}
            onDecline={(reason) => act.log({ kind: "bf-decline",
              capId: r.id, reason }, t("swIntelOps.bfDeclined"))} />))}
        {rows.length === 0 && (
          <li className={s.muted}>{t("swIntelOps.bfEmpty")}</li>)}
      </ul>
      <Basis>{t("swIntelOps.bfBasis")}</Basis>
    </Page>
  );
}

function Row(p: { r: Risk; can: boolean; done: boolean;
  name: (id: string) => string; onBook(): void; onDecline(reason: string):
  void }) {
  const r = p.r;
  const { t } = useLocale();
  return (
    <Card as="li" variant="flat" pad="md">
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>{r.label}</h2>
        <Pill strong={r.level !== "thin"}>{t(LEVEL[r.level])}</Pill>
      </div>
      <p className={s.meta}>
        {r.holders.length === 0 ? t("swIntelOps.bfNobody")
          : t("swIntelOps.bfHeldBy", { names: r.holders.map(p.name)
            .join(", ") })} {r.basis}</p>
      {r.state === "booked" && (
        <p role="status">{p.done ? t("swIntelOps.bfPlanBookedDone")
          : t("swIntelOps.bfPlanBooked")}</p>)}
      {r.state === "declined" && (
        <p className={s.meta}>{t("swIntelOps.bfDeclined")}</p>)}
      {r.state === "declined" && (
        <DeclineReason reason={r.declineReason} className={s.meta} />)}
      {r.state === "open" && r.proposal !== null && (
        <>
          <p>{t("swIntelOps.bfProposed", { title: r.proposal.title,
            name: p.name(r.proposal.successorId),
            due: r.proposal.dueDate })}</p>
          {p.can && (
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={p.onBook}>{t("swIntelOps.bfBookBtn")}</button>
              <DeclineControl label={t("swIntelOps.cmnDecline")}
                className={`${b.btn} ${b.quiet}`}
                title={t("swIntelOps.bfDeclineTitle")}
                submitLabel={t("swIntelOps.cmnDecline")}
                onDecline={p.onDecline} />
            </div>)}
        </>)}
      {r.state === "open" && r.proposal === null && (
        <p className={s.meta}>{t("swIntelOps.bfNoPlan")}</p>)}
    </Card>
  );
}
