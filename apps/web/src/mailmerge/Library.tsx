import { useState } from "react";
import { templatesOf } from "../asks/model";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card as KitCard, SectionHeader } from "../ui/kit";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { Card } from "./Card";
import { CATEGORIES, CATEGORY_LABEL, type Category } from "./library";
import { fromRequest, fromSample, matches, samplesIn } from "./model";
import { templateId, type MergeTemplate, type Saved } from "./state";
import s from "../asks/asks.module.css";
import m from "./mailmerge.module.css";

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
    <div className={`${s.page} ${s.frame}`}>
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
        <SectionHeader id="mm-mine" level={2}
          title={t("mailmerge.mine")} />
        {mine.length === 0 ? (state.mmTemplates.length === 0
          ? <Empty compact title={t("mailmerge.mineNone")} /> : none)
          : (
            <ul className={s.cards}>
              {mine.map((x) => (
                <Card key={x.id} id={x.id} name={x.name}
                  category={x.category} signing={x.signing} sample={false}
                  summary={x.body.slice(0, 90)}>
                  <a className={`${b.btn} ${b.secondary}`}
                    href={hrefOf("mailmerge", "t", x.id)}>
                    {t("mailmerge.open")}</a>
                  <a className={`${b.btn} ${b.primary}`}
                    href={hrefOf("mailmerge", "bulk", x.id)}>
                    {t("mailmerge.make")}</a>
                </Card>))}
            </ul>)}
      </KitCard>
      <KitCard as="section" labelledBy="mm-samples" pad="md">
        <SectionHeader id="mm-samples" level={2}
          title={t("mailmerge.samples")} />
        {samples.length === 0 ? none : (
          <ul className={s.cards}>
            {samples.map((x) => (
              <Card key={x.id} id={x.id} name={x.name[lang]}
                category={x.category} signing={x.signing} sample
                summary={x.summary[lang]}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => clone(fromSample(x, lang), "cloned")}>
                  {t("mailmerge.use")}</button>
              </Card>))}
          </ul>)}
      </KitCard>
      <KitCard as="section" labelledBy="mm-req" pad="md">
        <SectionHeader id="mm-req" level={2}
          title={t("mailmerge.fromRequests")} />
        <p className={s.muted}>{t("mailmerge.fromRequestsLede")}</p>
        {requests.length === 0 ? none : (
          <ul className={s.cards}>
            {requests.map((x) => (
              <Card key={x.id} id={x.id} name={x.name} category="general"
                signing={x.signing} sample={false} summary={x.summary}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => clone(fromRequest(x, lang), "cloned")}>
                  {t("mailmerge.copy")}</button>
              </Card>))}
          </ul>)}
      </KitCard>
      <PageFoot />
    </div>
  );
}
