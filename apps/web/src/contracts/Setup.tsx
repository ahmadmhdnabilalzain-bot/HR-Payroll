import { useState } from "react";
import { buttonClass } from "../ui/Button";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Page, Rules, Tabs, WhyLine } from "./Bits";
import { countExplain } from "./explain";
import type { Settings } from "./model";
import { settingsOk } from "./plan";
import type { Contracts } from "./useContracts";
import s from "./contracts.module.css";

const num = (t: string): number => /^\d{1,3}$/.test(t.trim())
  ? Number(t) : -1;

/** `#/contracts/setup`: the reminder lead times, the default owner role
 * and the rule about who may sign off. One company, one setting. */
export function SetupPage(p: { c: Contracts }) {
  const { c } = p;
  const { say, settings } = c;
  const toast = useToast();
  const [expiry, setExpiry] = useState(String(settings.expiryLeadDays));
  const [notice, setNotice] = useState(String(settings.noticeLeadDays));
  const [role, setRole] = useState<Settings["ownerRole"]>(
    settings.ownerRole);
  const [sep, setSep] = useState(settings.separateSigner);
  const next: Settings = { expiryLeadDays: num(expiry),
    noticeLeadDays: num(notice), ownerRole: role, separateSigner: sep };
  const ok = settingsOk(next);
  if (!c.canWork) return <Page title={say("na.title")}>
    <p className={s.muted}>{say("na.body")}</p></Page>;
  return (
    <Page title={say("set.title")}>
      <Tabs at="setup" c={c} />
      <p className={s.muted}>{say("set.intro")}</p>
      <Rules say={say} ex={countExplain({ say, id: "contracts-setup",
        title: say("set.title"), subject: say("x.subject"),
        summary: say("set.summary"), items: [say("set.expiry"),
          say("set.notice"), say("set.role")], rules: ["x.r.lead",
          "x.r.status"], inputs: [{ label: say("x.lead"), value:
            say("x.days", { n: settings.expiryLeadDays }) }] })} />
      <Card pad="lg">
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        if (!ok) return;
        c.act({ type: "con-setting", settings: next, by: c.me,
          on: c.today });
        toast.show(say("set.saved")); }}>
        <label className={s.field}>{say("set.expiry")}
          <input value={expiry} inputMode="numeric" dir="ltr"
            onChange={(e) => setExpiry(e.target.value)} /></label>
        <p className={s.muted}>{say("set.expiryNote")}</p>
        <label className={s.field}>{say("set.notice")}
          <input value={notice} inputMode="numeric" dir="ltr"
            onChange={(e) => setNotice(e.target.value)} /></label>
        <p className={s.muted}>{say("set.noticeNote")}</p>
        <label className={s.field}>{say("set.role")}
          <select value={role} onChange={(e) =>
            setRole(e.target.value as Settings["ownerRole"])}>
            <option value="hr">{say("set.roleHr")}</option>
            <option value="gm">{say("set.roleGm")}</option>
          </select></label>
        <label className={s.check}>
          <input type="checkbox" checked={sep} onChange={(e) =>
            setSep(e.target.checked)} />{say("set.separate")}</label>
        <p className={s.muted}>{say("set.reminders")}</p>
        <WhyLine why={ok ? null : "lead"} say={say} />
        <div className={s.actions}>
          <button type="submit" className={buttonClass("primary")}
            disabled={!ok}>{say("set.save")}</button>
        </div>
      </form>
      </Card>
    </Page>
  );
}
