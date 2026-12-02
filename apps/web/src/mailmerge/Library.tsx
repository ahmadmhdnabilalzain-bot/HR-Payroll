import { useId, useState, type ReactNode } from "react";
import type { RequestTypeId } from "../demo/data/signing-types";
import { stepsFor, templatesOf } from "../asks/model";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card as KitCard, SectionHeader } from "../ui/kit";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import t0 from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { CATEGORIES, CATEGORY_LABEL, type Category } from "./library";
import {
  fromRequest,
  fromSample,
  matches,
  ruleLabel,
  samplesIn,
} from "./model";
import { templateId, type MergeTemplate, type Saved } from "./state";
import s from "../asks/asks.module.css";
import m from "./mailmerge.module.css";

/**
 * One template as a card: its name, category and what it is for, who
 * signs and in which order (numbered, from the Who-signs table as HR
 * has it now), the closest rule it follows, and its actions. A flat
 * card: it sits inside a block card.
 */
function TemplateCard(p: { id: string; name: string; category: Category;
  summary: string; signing: RequestTypeId; sample: boolean;
  children: ReactNode }) {
  const { data, state } = useDemo();
  const { t, lang } = useLocale();
  const nameId = useId();
  const steps = stepsFor(data, state, p.signing);
  return (
    <li data-card={p.id}>
      <KitCard as="article" variant="flat" container pad="md"
        labelledBy={nameId}>
        <div className={m.stack}>
          <span id={nameId} className={m.cardName}>{p.name}</span>
          <span className={s.muted}>{CATEGORY_LABEL[p.category][lang]}</span>
          <span>{p.summary}</span>
          <div className={m.stack}>
            <span className={s.muted}>{t("mailmerge.signedBy")}</span>
            {steps.length === 0 ? <p className={s.warn}>
              {t("mailmerge.noChain")}</p> : (
              <ol className={s.muted} data-chain={p.id}>
                {steps.map((x, i) => (
                  <li key={i}>{data.signing.roleText[x.role]}</li>))}
              </ol>)}
            <span className={s.muted}>{t("mailmerge.rule",
              { rule: ruleLabel(data, p.signing) })}</span>
          </div>
          {p.sample && <span className={s.muted}>
            {t("mailmerge.sampleNote")}</span>}
          <div className={m.actions}>{p.children}</div>
        </div>
      </KitCard>
    </li>
  );
}

/**
 * `#/mailmerge`: the library. Search and a category filter over the
 * samples, HR's own templates and the letters staff can request; a card
 * each, with who signs and in which order. Cloning copies a sample or a
 * request template into HR's own and opens it in the editor.
 */
export function Library() {
  const { data, state, dispatch } = useDemo();
  const { t, lang } = useLocale();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "all">("all");
  const clone = (tpl: MergeTemplate, what: Saved): void => {
    dispatch({ type: "mm-template-save", template: tpl, what });
    toast.show(t("mailmerge.cloned"));
    navigate("mailmerge", "t", templateId(state.mmSeq));
  };
  const samples = samplesIn(cat, q, lang);
  const mine = state.mmTemplates.filter((x) => (cat === "all" ||
    x.category === cat) && matches(x.name, q));
  const requests = templatesOf(data, state).filter((x) =>
    x.group === "letters" && cat === "all" && matches(x.name, q));
  const none = <p className={s.muted}>{t("mailmerge.none")}</p>;
  return (
    <div className={t0.page}>
      <PageHead title={t("mailmerge.title")} lede={t("mailmerge.lede")}
        actions={(
          <a className={`${b.btn} ${b.primary}`}
            href={hrefOf("mailmerge", "t", "new")}>
            {t("mailmerge.newBlank")}</a>)} />
      <div className={m.row}>
        <input type="search" className={s.search} value={q}
          aria-label={t("mailmerge.search")}
          placeholder={t("mailmerge.search")}
          onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className={s.chips} role="group"
        aria-label={t("mailmerge.fCategory")}>
        {(["all", ...CATEGORIES] as const).map((c) => (
          <button key={c} type="button" aria-pressed={cat === c}
            className={cat === c ? `${s.chip} ${m.chipOn}` : s.chip}
            onClick={() => setCat(c)}>
            {c === "all" ? t("mailmerge.allCategories")
              : CATEGORY_LABEL[c][lang]}</button>))}
      </div>
      <KitCard as="section" labelledBy="mm-mine" pad="md" container>
        <div className={m.stack}>
          <SectionHeader id="mm-mine" level={2}
            title={t("mailmerge.mine")} />
          {mine.length === 0 ? (state.mmTemplates.length === 0
            ? <Empty compact title={t("mailmerge.mineNone")} /> : none)
            : (
              <ul className={m.cards}>
                {mine.map((x) => (
                  <TemplateCard key={x.id} id={x.id} name={x.name}
                    category={x.category} signing={x.signing} sample={false}
                    summary={x.body.slice(0, 90)}>
                    <a className={`${b.btn} ${b.secondary}`}
                      href={hrefOf("mailmerge", "t", x.id)}>
                      {t("mailmerge.open")}</a>
                    <a className={`${b.btn} ${b.primary}`}
                      href={hrefOf("mailmerge", "bulk", x.id)}>
                      {t("mailmerge.make")}</a>
                  </TemplateCard>))}
              </ul>)}
        </div>
      </KitCard>
      <KitCard as="section" labelledBy="mm-samples" pad="md" container>
        <div className={m.stack}>
          <SectionHeader id="mm-samples" level={2}
            title={t("mailmerge.samples")} />
          {samples.length === 0 ? none : (
            <ul className={m.cards}>
              {samples.map((x) => (
                <TemplateCard key={x.id} id={x.id} name={x.name[lang]}
                  category={x.category} signing={x.signing} sample
                  summary={x.summary[lang]}>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    onClick={() => clone(fromSample(x, lang), "cloned")}>
                    {t("mailmerge.use")}</button>
                </TemplateCard>))}
            </ul>)}
        </div>
      </KitCard>
      <KitCard as="section" labelledBy="mm-req" pad="md" container>
        <div className={m.stack}>
          <SectionHeader id="mm-req" level={2}
            title={t("mailmerge.fromRequests")} />
          <p className={s.muted}>{t("mailmerge.fromRequestsLede")}</p>
          {requests.length === 0 ? none : (
            <ul className={m.cards}>
              {requests.map((x) => (
                <TemplateCard key={x.id} id={x.id} name={x.name}
                  category="general" signing={x.signing} sample={false}
                  summary={x.summary}>
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    onClick={() => clone(fromRequest(x, lang), "cloned")}>
                    {t("mailmerge.copy")}</button>
                </TemplateCard>))}
            </ul>)}
        </div>
      </KitCard>
      <PageFoot />
    </div>
  );
}
