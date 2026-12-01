import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { mayAct } from "./access";
import { creepRows, type Creep } from "./creep";
import { addDaysIso } from "./source";
import { Empty } from "../../ui/templates";
import { Basis, Page, Pill, Strip, useAct, useOps } from "./ui";
import s from "./ops.module.css";
import { Card, SectionHeader } from "../../ui/kit";

/**
 * `#/intel/role-creep`: people whose recent work no longer matches
 * their role profile. A prompt to look, with the items it counted; it
 * never touches a grade. "Book a review" makes a task for the line
 * manager; "Decline" needs a reason, which stays in the page's own log.
 */
export function CreepPage() {
  const c = useOps();
  const { t } = useLocale();
  const rows = creepRows(c);
  const prompts = rows.filter((r) => r.prompt);
  const th = c.set.creep;
  return (
    <Page id="intel-creep" title={t("swIntelOps.crTitle")}
      state={prompts.length === 0 ? { word: t("swW2B.crNoPrompts"),
        tone: "success" }
        : { word: t("swW2B.crToLook", { n: String(prompts.length) }),
          tone: "warning" }}
      lede={t("swIntelOps.crLede")}>
      <Strip items={[[t("swIntelOps.crStripPrompts"), prompts.length],
        [t("swIntelOps.crStripChecked"), rows.length],
        [t("swIntelOps.crStripAt"), t("swIntelOps.crStripAtValue",
          { items: String(th.minItems), pct: String(th.sharePct) })]]} />
      <ul className={s.list} aria-label={t("swIntelOps.crTitle")}>
        {prompts.map((r) => <Row key={r.employeeId} r={r} />)}
        {prompts.length === 0 && (
          <li><Empty compact title={t("swW2B.crNoneTitle")}
            why={t("swW2B.crNoneWhy")} /></li>)}
      </ul>
      {rows.length > prompts.length && (
        <Card as="section" labelledBy="cr-all">
          <SectionHeader level={2} id="cr-all"
            title={t("swIntelOps.crBelow")} />
          <p className={s.muted}>{t("swIntelOps.crBelowNote")}</p>
          <ul className={s.list}>
            {rows.filter((r) => !r.prompt).map((r) => (
              <li key={r.employeeId} className={s.cardHead}>
                <span>{t("swIntelOps.crPersonRole",
                  { name: c.name(r.employeeId), role: r.roleTitle })}</span>
                <span className={s.meta}>{t("swIntelOps.crOutsideMeta",
                  { out: String(r.outside.length),
                    all: String(r.items.length) })}</span>
              </li>))}
          </ul>
        </Card>)}
      <Basis>{t("swIntelOps.crBasis")}</Basis>
    </Page>
  );
}

function Row(p: { r: Creep }) {
  const c = useOps();
  const act = useAct();
  const { t } = useLocale();
  const r = p.r;
  const [reason, setReason] = useState("");
  const can = mayAct(c.viewer);
  const mgr = c.person(r.employeeId)?.approverId ?? c.viewer.me;
  return (
    <Card as="li" variant="flat" pad="md">
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>{c.name(r.employeeId)}</h2>
        <Pill strong>{t("swIntelOps.crPill",
          { pct: String(r.sharePct) })}</Pill>
      </div>
      <p className={s.meta}>{t("swIntelOps.crRoleGrade",
        { role: r.roleTitle, grade: r.gradeText })}</p>
      <p>{t("swIntelOps.crMismatch", { out: String(r.outside.length),
        all: String(r.items.length) })}</p>
      <ul>
        {r.outside.map((i) => (
          <li key={i.id}>{i.higherRole === null
            ? t("swIntelOps.crTaskDue", { title: i.title, due: i.due })
            : t("swIntelOps.crTaskDueHigher", { title: i.title,
              due: i.due, role: i.higherRole })}</li>))}
      </ul>
      <p className={s.basis}>{r.basis}</p>
      {r.state === "booked" && (
        <p role="status">{t("swIntelOps.crBooked")}</p>)}
      {r.state === "declined" && (
        <p className={s.meta}>{t("swIntelOps.cmnDeclined",
          { reason: r.reason ?? "" })}</p>)}
      {r.state === "open" && can && (
        <div className={s.form}>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.book({ title: t("swIntelOps.crTaskTitle",
                { name: c.name(r.employeeId) }), assigneeId: mgr,
              dueDate: addDaysIso(c.asOf, 14), note: r.basis },
              (taskId) => ({ kind: "cr-book", employeeId: r.employeeId,
                taskId }), t("swIntelOps.cmnReviewBooked"))}>
              {t("swIntelOps.crBookBtn")}</button>
          </div>
          <label className={s.field}>
            <span>{t("swIntelOps.cmnReason")}</span>
            <input className={s.input} value={reason}
              onChange={(e) => setReason(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={reason.trim() === ""} onClick={() => act.log({
              kind: "cr-decline", employeeId: r.employeeId,
              reason: reason.trim() }, t("swIntelOps.cmnPromptDeclined"))}>
            {t("swIntelOps.cmnDecline")}</button>
        </div>)}
    </Card>
  );
}
