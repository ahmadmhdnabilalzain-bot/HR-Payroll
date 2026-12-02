import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { DownloadPdf } from "../../pdf";
import b from "../../ui/button.module.css";
import { mayAct, mayStartRollCall } from "./access";
import { checkClash } from "./clash";
import { ALL_SITES, closureDoc, membersOf, nextEscalation, rollCalls,
  simulate, visibleMembers, waitingFor, type Member, type RollCall }
  from "./rollcall";
import { clashRulesOf } from "./source";
import { Empty } from "../../ui/templates";
import { Basis, ClashNotes, Page, Strip, useAct, useOps } from "./ui";
import s from "./ops.module.css";
import { Avatar, Card, SectionHeader } from "../../ui/kit";

/**
 * `#/intel/roll-call`: in an emergency, who is safe and who needs help.
 * Each person answers for themselves, in the app: there is no location
 * tracking. The live view is a list. Push, WhatsApp and SMS are seams
 * that are not connected here.
 */
export function RollCallPage() {
  const c = useOps();
  const { t } = useLocale();
  const all = rollCalls(c);
  const mine = waitingFor(c, c.viewer.me);
  return (
    <Page id="intel-rc" title={t("swIntelOps.rcTitle")}
      state={all.some((r) => !r.closed)
        ? { word: t("swW2B.rcOpenN",
          { n: String(all.filter((r) => !r.closed).length) }),
        tone: "warning" } : { word: t("swW2B.rcNoneOpen") }}
      lede={t("swIntelOps.rcLede")}>
      {mine.map((r) => <Ask key={r.id} r={r} />)}
      {mayStartRollCall(c.viewer) && <Start />}
      <ul className={s.list} aria-label={t("swIntelOps.rcAria")}>
        {all.map((r) => <RollCard key={r.id} r={r} />)}
        {all.length === 0 && (
          <li><Empty compact title={t("swW2B.rcNoneTitle")}
            why={t("swW2B.rcNoneWhy")} />
          </li>)}
      </ul>
      <Basis>{t("swIntelOps.rcBasis")}</Basis>
    </Page>
  );
}

function Ask(p: { r: RollCall }) {
  const c = useOps();
  const act = useAct();
  const { t } = useLocale();
  const say = (answer: "safe" | "help"): void => act.log({
    kind: "rc-answer", rcId: p.r.id, employeeId: c.viewer.me, answer },
  answer === "safe" ? t("swIntelOps.rcThanks")
    : t("swIntelOps.rcMarkedHelp"));
  return (
    <Card as="section" variant="tinted" tone="attention" pad="md" container
      ariaLabel={t("swIntelOps.rcAskAria")}>
      <div role="alert">
        <p><strong>{t("swIntelOps.rcAskHead", { site: p.r.siteName })}</strong>
          {" "}{t("swIntelOps.rcAreYouSafe")}</p>
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => say("safe")}>
            {t("swIntelOps.rcSafeBtn")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => say("help")}>
            {t("swIntelOps.rcHelpBtn")}</button>
        </div>
      </div>
    </Card>
  );
}

function Start() {
  const c = useOps();
  const act = useAct();
  const { t } = useLocale();
  const [site, setSite] = useState(ALL_SITES);
  const [drill, setDrill] = useState("");
  const warn = drill === "" ? [] : checkClash({ date: drill, kind: "drill" },
    clashRulesOf(c));
  const n = membersOf(c, site).length;
  return (
    <Card as="section" labelledBy="rc-start" container>
      <SectionHeader level={2} id="rc-start" title={t("swIntelOps.rcStart")} />
      <div className={s.row}>
        <label className={s.field}><span>{t("swIntelOps.rcWho")}</span>
          <select className={s.input} value={site}
            onChange={(e) => setSite(e.target.value)}>
            <option value={ALL_SITES}>{t("swIntelOps.rcEveryone")}</option>
            {c.d.intelOps.sites.map((x) => (
              <option key={x.id} value={x.id}>{x.name}</option>))}
          </select></label>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={!mayAct(c.viewer) || n === 0}
          onClick={() => act.log({ kind: "rc-start", rcId:
            act.nextId("rc"), siteId: site, members: membersOf(c, site) },
          t("swIntelOps.rcStarted", { n: String(n) }))}>
          {t("swIntelOps.rcStartFor", { n: String(n) })}</button>
      </div>
      <div className={s.row}>
        <label className={s.field}><span>{t("swIntelOps.rcDrill")}</span>
          <input type="date" className={s.input} value={drill}
            onChange={(e) => setDrill(e.target.value)} /></label>
      </div>
      <ClashNotes warnings={warn} name={c.name} />
    </Card>
  );
}

function Group(p: { title: string; rows: readonly Member[]; id: string }) {
  const c = useOps();
  const { t } = useLocale();
  return (
    <Card as="section" labelledBy={p.id} informational>
      <SectionHeader level={3} id={p.id} title={t("swIntelOps.rcGroupTitle",
        { title: p.title, n: String(p.rows.length) })} />
      <ul className={s.names}>
        {p.rows.map((m) => (
          <li key={m.employeeId} className={s.personRow}>
            <Avatar id={m.employeeId} name={c.name(m.employeeId)}
              size={24} />
            <span>{m.escalated.length > 0
              ? t("swIntelOps.rcToldRow", { name: c.name(m.employeeId),
                names: m.escalated.map(c.name).join(
                  ` ${t("swIntelOps.rcThen")} `) })
              : c.name(m.employeeId)}</span></li>))}
        {p.rows.length === 0 && (
          <li className={s.muted}>{t("swIntelOps.rcNoOne")}</li>)}
      </ul>
    </Card>
  );
}

function RollCard(p: { r: RollCall }) {
  const c = useOps();
  const act = useAct();
  const { t } = useLocale();
  const r = p.r;
  const can = mayStartRollCall(c.viewer);
  const see = (xs: readonly Member[]): Member[] => visibleMembers(c, r, xs);
  const pending = r.notYet.filter((m) => nextEscalation(c, m) !== null);
  return (
    <Card as="li" variant="flat" pad="md" container>
      <div className={s.cardHead}>
        <SectionHeader level={3} title={r.siteName} />
        <span className={s.meta}>{t(r.closed ? "swIntelOps.rcStartedClosed"
          : "swIntelOps.rcStartedOpen", { on: r.startedOn,
          by: c.name(r.startedBy) })}</span>
      </div>
      {can && (
        <Strip items={[[t("swIntelOps.rcInGroup"), r.members.length],
          [t("swIntelOps.rcSafe"), r.safe.length],
          [t("swIntelOps.rcNeedHelp"), r.needHelp.length],
          [t("swIntelOps.rcNoAnswer"), r.notYet.length]]} />)}
      <Group id={`${r.id}-help`} title={t("swIntelOps.rcNeedHelp")}
        rows={see(r.needHelp)} />
      <Group id={`${r.id}-no`} title={t("swIntelOps.rcNoAnswer")}
        rows={see(r.notYet)} />
      <Group id={`${r.id}-safe`} title={t("swIntelOps.rcSafe")}
        rows={see(r.safe)} />
      {can && (
        <div className={s.actions}>
          {!r.closed && (
            <>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={pending.length === 0}
                onClick={() => act.logMany(pending.map((m) => ({ e: {
                  kind: "rc-escalate" as const, rcId: r.id,
                  employeeId: m.employeeId,
                  toId: nextEscalation(c, m)! } })),
                t("swIntelOps.rcEscalated",
                  { n: String(pending.length) }))}>
                {t("swIntelOps.rcEscalateBtn",
                  { n: String(pending.length) })}</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={r.notYet.length === 0}
                onClick={() => act.logMany(simulate(r, 5).map((x) => ({
                  e: { kind: "rc-answer" as const, rcId: r.id,
                    employeeId: x.employeeId, answer: x.answer },
                  by: x.employeeId })), t("swIntelOps.rcTestAdded"))}>
                {t("swIntelOps.rcTestBtn")}</button>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => act.log({ kind: "rc-close", rcId: r.id },
                  t("swIntelOps.rcClosed"))}>
                {t("swIntelOps.rcCloseBtn")}</button>
            </>)}
          {r.closed && (
            <DownloadPdf doc={() => closureDoc(c, r)}
              filename={`roll-call-${r.id}`} />)}
        </div>)}
    </Card>
  );
}
