import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { defaultTemplate, ruleWord, rungWord, TOKENS } from "./letter";
import type { Rung, Template, WarnRule } from "./state";
import s from "./warnings.module.css";

const RUNGS: readonly Rung[] = ["caution", "warning"];
const MAX_STEPS = 5;
const num = (v: string, min: number): number =>
  Math.max(min, Math.floor(Number(v) || 0));

/** One rule's row: on or off, how many events, in how many days. */
function RuleRow(p: { rule: WarnRule; disabled: boolean;
  onChange: (r: WarnRule) => void }) {
  const { lang, t } = useLocale();
  const r = p.rule;
  return (
    <div className={s.rule} data-testid={`warn-rule-${r.id}`}>
      <label className={s.check}>
        <input type="checkbox" checked={r.enabled} disabled={p.disabled}
          onChange={(e) => p.onChange({ ...r, enabled: e.target.checked })} />
        {ruleWord(r.id, lang)}
      </label>
      <div className={s.field}>
        <label className={s.label} htmlFor={`warn-n-${r.id}`}>
          {t("warnings.threshold")}</label>
        <input id={`warn-n-${r.id}`} className={s.input} type="number"
          min={1} value={r.threshold} disabled={p.disabled}
          onChange={(e) => p.onChange({ ...r,
            threshold: num(e.target.value, 1) })} />
      </div>
      <div className={s.field}>
        <label className={s.label} htmlFor={`warn-w-${r.id}`}>
          {t("warnings.window")}</label>
        <input id={`warn-w-${r.id}`} className={s.input} type="number"
          min={1} value={r.windowDays} disabled={p.disabled}
          onChange={(e) => p.onChange({ ...r,
            windowDays: num(e.target.value, 1) })} />
      </div>
    </div>
  );
}

/** The wording of one rung, both languages, with a way back to the
 * prepared text. */
function TemplateEditor(p: { rung: Rung; value: Template;
  disabled: boolean; onChange: (v: Template) => void }) {
  const { lang, t } = useLocale();
  return (
    <div className={s.block}>
      <h3 className={s.label}>{rungWord(p.rung, lang)}</h3>
      <div className={s.field}>
        <label className={s.label} htmlFor={`warn-t-${p.rung}-en`}>
          {t("warnings.letterEn")}</label>
        <textarea id={`warn-t-${p.rung}-en`} className={s.area}
          value={p.value.en} disabled={p.disabled}
          onChange={(e) => p.onChange({ ...p.value, en: e.target.value })} />
      </div>
      <div className={s.field}>
        <label className={s.label} htmlFor={`warn-t-${p.rung}-ar`}>
          {t("warnings.letterAr")}</label>
        <textarea id={`warn-t-${p.rung}-ar`} className={s.area} dir="rtl"
          value={p.value.ar} disabled={p.disabled}
          onChange={(e) => p.onChange({ ...p.value, ar: e.target.value })} />
      </div>
      {!p.disabled && <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => p.onChange(defaultTemplate(p.rung))}>
          {t("warnings.resetTemplate")}</button></div>}
    </div>
  );
}

/** `#/warnings/settings`: this client's rules, ladder, standard day and
 * letter wording. HR saves (a version is audited); the General manager
 * reads. Every value starts as an example and every rule starts off:
 * the client's own penalty regulation sets them. */
export function WarningSettings() {
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const set = state.warnSettings;
  const [rules, setRules] = useState(set.rules);
  const [ladder, setLadder] = useState(set.ladder);
  const [hours, setHours] = useState(String(set.standardMinutes / 60));
  const [tpl, setTpl] = useState<Record<Rung, Template>>({
    caution: set.templates.caution ?? defaultTemplate("caution"),
    warning: set.templates.warning ?? defaultTemplate("warning") });
  const may = state.role === "hr" && !state.readOnly;
  if (state.role !== "hr" && state.role !== "gm") {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={t("warnings.settingsTitle")} />
        <p className={s.note} role="status">{t("warnings.outside")}</p>
        <PageFoot />
      </section>
    );
  }
  const keep = (r: Rung): Template | null => {
    const d = defaultTemplate(r);
    return tpl[r].en === d.en && tpl[r].ar === d.ar ? null : tpl[r];
  };
  const save = (): void => {
    dispatch({ type: "warn-settings", on: data.people.asOf,
      by: personFor(data, state.role), settings: { rules, ladder,
        standardMinutes: Math.max(60, Math.round(Number(hours) * 60) ||
          set.standardMinutes),
        templates: { caution: keep("caution"), warning: keep("warning") } } });
    toast.show(t("warnings.toastSettings"));
  };
  return (
    <form className={`${s.page} ${s.frame}`} aria-labelledby="ws-h"
      onSubmit={(e) => { e.preventDefault(); if (may) save(); }}>
      <PageHead id="ws-h" title={t("warnings.settingsTitle")}
        lede={t("warnings.settingsLede")}
        back={{ label: t("warnings.title"), href: hrefOf("warnings") }} />
      <p className={s.note}>{t("warnings.settingsExample")}</p>
      <div className={s.block}>
        <h2 className={s.h2}>{t("warnings.rulesTitle")}</h2>
        <div className={s.rules}>
          {rules.map((r) => (
            <RuleRow key={r.id} rule={r} disabled={!may}
              onChange={(n) => setRules(rules.map((x) =>
                x.id === n.id ? n : x))} />))}
        </div>
        <div className={s.field}>
          <label className={s.label} htmlFor="warn-hours">
            {t("warnings.standardDay")}</label>
          <input id="warn-hours" className={s.input} type="number" min={1}
            step={0.5} value={hours} disabled={!may}
            onChange={(e) => setHours(e.target.value)} />
        </div>
      </div>
      <div className={s.block}>
        <h2 className={s.h2}>{t("warnings.ladderTitle")}</h2>
        <p className={s.muted}>{t("warnings.ladderHelp")}</p>
        {ladder.map((r, i) => (
          <div key={i} className={s.field}>
            <label className={s.label} htmlFor={`warn-step-${i}`}>
              {t("warnings.stepN", { n: i + 1 })}</label>
            <select id={`warn-step-${i}`} className={s.input} value={r}
              disabled={!may} onChange={(e) => setLadder(ladder.map(
                (x, j) => j === i ? e.target.value as Rung : x))}>
              {RUNGS.map((x) => (
                <option key={x} value={x}>{rungWord(x, lang)}</option>))}
            </select>
          </div>))}
        {may && <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={ladder.length >= MAX_STEPS}
            onClick={() => setLadder([...ladder, "warning"])}>
            {t("warnings.addStep")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={ladder.length <= 1}
            onClick={() => setLadder(ladder.slice(0, -1))}>
            {t("warnings.removeStep")}</button>
        </div>}
        <p className={s.muted}>{t("warnings.notBuilt")}</p>
      </div>
      <div className={s.block}>
        <h2 className={s.h2}>{t("warnings.templatesTitle")}</h2>
        <p className={s.tokens}>{t("warnings.tokensHelp", {
          tokens: TOKENS.map((x) => `{${x}}`).join(" ") })}</p>
        {RUNGS.map((r) => (
          <TemplateEditor key={r} rung={r} value={tpl[r]} disabled={!may}
            onChange={(v) => setTpl({ ...tpl, [r]: v })} />))}
      </div>
      {may && <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {t("warnings.saveSettings")}</button></div>}
      <PageFoot />
    </form>
  );
}
