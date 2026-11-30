import { useMemo, useState } from "react";
import { CrmTemplate, type CrmNudgeRule, type CrmQuoteRule,
  type CrmRenewalRule, type CrmTemplateEdits } from "../api/contract";
import { AmountInput, parseAmount } from "./bits";
import { Btn, Multi, Pick, Problems, Text, Tick } from "./setup-bits";
import { aedText, issueLines, wholeOf } from "./setup-util";
import type { Crm } from "./useCrm";
import s from "./crm-setup.module.css";

type Save = (e: CrmTemplateEdits) => void;
interface Props { crm: Crm; edits: CrmTemplateEdits | null; save: Save }

/** Renewal rule: when, how soon to remind, who, what it carries. */
function RenewalRule(p: Props) {
  const { say, tpl } = p.crm;
  const [r, setR] = useState<CrmRenewalRule>(tpl.renewal);
  const [term, setTerm] = useState(r.termMonths === null ? ""
    : String(r.termMonths));
  const [remind, setRemind] = useState(String(r.remindDaysBefore));
  const built: CrmRenewalRule = { ...r,
    termMonths: term.trim() === "" ? null : wholeOf(term),
    remindDaysBefore: wholeOf(remind) };
  const lines = useMemo(() => {
    const x = CrmTemplate.safeParse({ ...tpl, renewal: built });
    return x.success ? [] : issueLines(x.error, say);
  }, [built, tpl, say]);
  const stages: [string, string][] = [["", say("set.ren.noStage")],
    ...tpl.stages.map((st): [string, string] =>
      [st.id, p.crm.label(st.label)])];
  return (
    <section className={s.panel} aria-labelledby="set-ren">
      <h3 className={s.h3} id="set-ren">{say("set.ren")}</h3>
      <Tick label={say("set.ren.on")} on={r.enabled}
        onChange={(v) => setR({ ...r, enabled: v })} />
      <div className={s.grid}>
        <Text label={say("set.ren.term")} value={term} inputMode="numeric"
          dir="ltr" onChange={setTerm} />
        <Text label={say("set.ren.remind")} value={remind}
          inputMode="numeric" dir="ltr" onChange={setRemind} />
        <Pick label={say("set.ren.owner")} value={r.ownerRole}
          options={[["account_owner", say("set.owner.account_owner")],
            ["sales_manager", say("set.owner.sales_manager")]]}
          onChange={(v) => setR({ ...r,
            ownerRole: v as CrmRenewalRule["ownerRole"] })} />
        <Pick label={say("set.ren.stage")} value={r.renewalStage}
          options={stages}
          onChange={(v) => setR({ ...r, renewalStage: v })} />
      </div>
      <Multi legend={say("set.ren.attach")} empty={say("set.none")}
        picks={tpl.attachmentKinds.map((a): [string, string] =>
          [a.id, p.crm.label(a.label)])}
        chosen={r.attachKinds}
        onChange={(v) => setR({ ...r, attachKinds: v })} />
      <Problems title={say("set.problems")} lines={lines} />
      <div className={s.row}>
        <Btn primary disabled={lines.length > 0}
          onClick={() => p.save({ ...(p.edits ?? {}), renewal: built })}>
          {say("set.save")}</Btn>
      </div>
    </section>
  );
}

/** Nudge rule: after how long, how often, how many. */
function NudgeRule(p: Props) {
  const { say, tpl } = p.crm;
  const [on, setOn] = useState(tpl.nudge.enabled);
  const [after, setAfter] = useState(String(tpl.nudge.afterDays));
  const [every, setEvery] = useState(String(tpl.nudge.everyDays));
  const [max, setMax] = useState(String(tpl.nudge.max));
  const built: CrmNudgeRule = { enabled: on, afterDays: wholeOf(after),
    everyDays: wholeOf(every), max: wholeOf(max) };
  const lines = useMemo(() => {
    const x = CrmTemplate.safeParse({ ...tpl, nudge: built });
    return x.success ? [] : issueLines(x.error, say);
  }, [built, tpl, say]);
  return (
    <section className={s.panel} aria-labelledby="set-nudge">
      <h3 className={s.h3} id="set-nudge">{say("set.nudge")}</h3>
      <Tick label={say("set.nudge.on")} on={on} onChange={setOn} />
      <div className={s.grid}>
        <Text label={say("set.nudge.after")} value={after} dir="ltr"
          inputMode="numeric" onChange={setAfter} />
        <Text label={say("set.nudge.every")} value={every} dir="ltr"
          inputMode="numeric" onChange={setEvery} />
        <Text label={say("set.nudge.max")} value={max} dir="ltr"
          inputMode="numeric" onChange={setMax} />
      </div>
      <Problems title={say("set.problems")} lines={lines} />
      <div className={s.row}>
        <Btn primary disabled={lines.length > 0}
          onClick={() => p.save({ ...(p.edits ?? {}), nudge: built })}>
          {say("set.save")}</Btn>
      </div>
    </section>
  );
}

interface Tier { text: string; role: "sales_manager" | "gm" }

/** Quote rule: validity, VAT and the sign-off tiers by amount. */
function QuoteRule(p: Props) {
  const { say, tpl } = p.crm;
  const [days, setDays] = useState(String(tpl.quote.validityDays));
  const [vat, setVat] = useState(String(tpl.quote.vatPercent));
  const [tiers, setTiers] = useState<Tier[]>(() => tpl.quote.tiers.map(
    (t) => ({ text: aedText(t.minTotal), role: t.role })));
  const parsed = tiers.map((t) => parseAmount(t.text));
  const built: CrmQuoteRule = { ...tpl.quote,
    validityDays: wholeOf(days), vatPercent: wholeOf(vat),
    tiers: tiers.map((t, i) => ({ minTotal: parsed[i] ?? -1,
      role: t.role })) };
  const lines = useMemo(() => {
    const x = CrmTemplate.safeParse({ ...tpl, quote: built });
    const own = x.success ? [] : issueLines(x.error, say);
    const bad = parsed.flatMap((v, i) => (v === null
      ? [say("set.q.badAmt", { n: i + 1 })] : []));
    return bad.length > 0 ? bad : own;
  }, [built, parsed, tpl, say]);
  const patch = (i: number, t: Partial<Tier>): void =>
    setTiers(tiers.map((x, j) => (j === i ? { ...x, ...t } : x)));
  return (
    <section className={s.panel} aria-labelledby="set-quote">
      <h3 className={s.h3} id="set-quote">{say("set.quote")}</h3>
      <div className={s.grid}>
        <Text label={say("set.q.validity")} value={days} dir="ltr"
          inputMode="numeric" onChange={setDays} />
        <Text label={say("set.q.vat")} value={vat} dir="ltr"
          inputMode="numeric" onChange={setVat} />
      </div>
      <h4 className={s.h3}>{say("set.q.tiers")}</h4>
      <p className={s.muted}>{say("set.q.help")}</p>
      {tiers.map((t, i) => (
        <div key={i} className={s.item} role="group"
          aria-label={say("set.q.tier", { n: i + 1 })}>
          <div className={s.grid}>
            <AmountInput label={`${say("set.q.amt")} (${i + 1})`}
              value={t.text} onChange={(v) => patch(i, { text: v })} />
            <Pick label={`${say("set.q.role")} (${i + 1})`} value={t.role}
              options={[["sales_manager", say("set.role.sales_manager")],
                ["gm", say("set.role.gm")]]}
              onChange={(v) => patch(i, { role: v as Tier["role"] })} />
          </div>
          <div className={s.row}>
            <Btn aria={`${say("set.remove")} ${say("set.q.tier",
              { n: i + 1 })}`}
              onClick={() => setTiers(tiers.filter((_, j) => j !== i))}>
              {say("set.remove")}</Btn>
          </div>
        </div>))}
      <Problems title={say("set.problems")} lines={lines} />
      <div className={s.row}>
        <Btn onClick={() => setTiers([...tiers,
          { text: "", role: "sales_manager" }])}>{say("set.q.add")}</Btn>
        <Btn primary disabled={lines.length > 0}
          onClick={() => p.save({ ...(p.edits ?? {}), quote: built })}>
          {say("set.save")}</Btn>
      </div>
    </section>
  );
}

/** The Rules editor: renewal, nudge and quote, each saved on its own. */
export function RulesEditor(p: Props) {
  return (
    <section className={s.stack} aria-labelledby="set-rules">
      <h2 className={s.h2} id="set-rules">{p.crm.say("set.rules")}</h2>
      <RenewalRule {...p} />
      <NudgeRule {...p} />
      <QuoteRule {...p} />
    </section>
  );
}
