import { useId, useMemo, useState } from "react";
import { chainFor } from "../asks/model";
import { ChainSteps } from "../asks/parts";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import { Paper } from "../ui/templates";
import t0 from "../ui/templates/templates.module.css";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { paragraphsOf, render, type Part } from "./engine";
import { FIELDS, knownKeys, PAY_KEYS, valuesFor } from "./fields";
import type { MergeTemplate } from "./state";
import s from "../asks/asks.module.css";
import m from "./mailmerge.module.css";

/** One part as text; a missing or unknown field is marked and bold. */
export function PartView(p: { part: Part }) {
  const x = p.part;
  if (x.kind === "text") return <span>{x.text}</span>;
  if (x.kind === "field") return <span className={m.field}>{x.text}</span>;
  return <span className={x.kind === "unknown" ? `${m.mark} ${m.markUnknown}`
    : m.mark} data-mark={x.kind}>{x.text}</span>;
}

const labelOf = (key: string, lang: "en" | "ar"): string =>
  FIELDS.find((f) => f.key === key)?.label[lang] ?? key;

/**
 * The per-person preview: choose a person, read the letter filled from
 * their record. A field the record lacks, or one that is not a field,
 * is marked in the text and listed below it: never left blank. While
 * Hide amounts is on the pay field shows its mask.
 */
export function Preview(p: { tpl: MergeTemplate }) {
  const { data, state } = useDemo();
  const { t, lang } = useLocale();
  const id = useId();
  const people = data.people.people().filter((x) => x.status !== "left");
  const [who, setWho] = useState(data.people.personas().employeeId);
  const tpl = p.tpl;
  const out = useMemo(() => {
    const v = valuesFor(data, state.role, who, tpl.lang) ?? {};
    const vals = amountsHidden(state) ? { ...v, ...Object.fromEntries(
      PAY_KEYS.map((k) => [k, v[k] === null ? null : MONEY_MASK])) } : v;
    const opts = { known: knownKeys(state.role) };
    return { body: render(tpl.body, vals, opts),
      to: render(tpl.addressee, vals, opts) };
  }, [data, state.role, state.hideAmounts, who, tpl.body, tpl.addressee,
    tpl.lang]);
  const miss = [...new Set([...out.body.missing, ...out.to.missing])];
  const unk = [...new Set([...out.body.unknown, ...out.to.unknown])];
  const chain = chainFor(data, state, tpl.signing, who);
  const list = (ks: string[]): string => ks.map((k) =>
    labelOf(k, lang)).join(", ");
  return (
    <Card as="section" labelledBy={id} container pad="md">
      <div className={m.form}>
        <SectionHeader id={id} level={2}
          title={t("mailmerge.previewTitle")} />
        <label className={t0.field}>{t("mailmerge.previewFor")}
          <select value={who} onChange={(e) => setWho(e.target.value)}>
            {people.map((x) => (
              <option key={x.id} value={x.id}>{x.name[lang]}</option>))}
          </select>
        </label>
        <div role="status" aria-live="polite">
          {miss.length === 0 && unk.length === 0
            ? <p className={s.muted}>{t("mailmerge.previewOk")}</p> : null}
          {miss.length > 0 && <p className={s.warn}
            data-preview="missing">
            {t("mailmerge.previewMissing", { keys: list(miss) })}</p>}
          {unk.length > 0 && <p className={s.warn}
            data-preview="unknown">
            {t("mailmerge.previewUnknown", { keys: unk.join(", ") })}</p>}
        </div>
        {amountsHidden(state) && <p className={s.muted}>
          {t("mailmerge.hideNote")}</p>}
        <Paper label={t("mailmerge.previewTitle")} title={tpl.name}
          company={data.companyName[tpl.lang]}
          date={formatDate(data.signing.asOf, lang)}>
          <div className={m.letter} dir={tpl.lang === "ar" ? "rtl" : "ltr"}
            lang={tpl.lang} data-testid="merge-letter">
            <p>{out.to.parts.map((x, i) => <PartView key={i} part={x} />)}</p>
            {paragraphsOf(out.body.parts).map((para, i) => (
              <p key={i}>{para.map((x, j) => <PartView key={j} part={x} />)}
              </p>))}
          </div>
        </Paper>
        <SectionHeader level={3} title={t("mailmerge.chainTitle")} />
        <ChainSteps chain={chain.steps} current={1} />
      </div>
    </Card>
  );
}
