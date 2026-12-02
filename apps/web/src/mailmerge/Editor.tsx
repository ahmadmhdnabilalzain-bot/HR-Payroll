import { useRef, useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import type { Letterhead, RequestTypeId } from
  "../demo/data/signing-types";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { Lang } from "../i18n/types";
import { Unavailable } from "./Unavailable";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import t0 from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { fieldsIn } from "./engine";
import { FIELDS, knownKeys } from "./fields";
import { FieldPicker } from "./FieldPicker";
import { CATEGORIES, CATEGORY_LABEL, type Category } from "./library";
import { blankTemplate, chainWords, signingRows } from "./model";
import { Preview } from "./Preview";
import { templateId, type MergeTemplate } from "./state";
import s from "../asks/asks.module.css";
import m from "./mailmerge.module.css";

const LIB = hrefOf("mailmerge");

/**
 * One merge template: name, category, language, who signs (chosen from
 * the Who-signs table, never per person), the text with a field picker,
 * and the per-person preview beside it. Saving is audited.
 */
export function Editor(p: { id: string }) {
  const { state } = useDemo();
  const { t, lang } = useLocale();
  const found = p.id === "new" ? blankTemplate(lang)
    : state.mmTemplates.find((x) => x.id === p.id) ?? null;
  if (found === null) {
    return <Unavailable back={{ label: t("mailmerge.back"),
      href: LIB }} />;
  }
  return <EditForm key={found.id} start={found} />;
}

function EditForm(p: { start: MergeTemplate }) {
  const { data, state, dispatch } = useDemo();
  const { t, lang } = useLocale();
  const toast = useToast();
  const [d, setD] = useState<MergeTemplate>(p.start);
  const [error, setError] = useState<string | null>(null);
  const body = useRef<HTMLTextAreaElement>(null);
  const set = (patch: Partial<MergeTemplate>): void =>
    setD((x) => ({ ...x, ...patch }));
  const isNew = d.id === "";
  const insert = (key: string): void => {
    const el = body.current;
    const at = el?.selectionStart ?? d.body.length;
    const end = el?.selectionEnd ?? at;
    set({ body: `${d.body.slice(0, at)}{{${key}}}${d.body.slice(end)}` });
  };
  const known = new Set(knownKeys(state.role));
  const used = fieldsIn(`${d.addressee}\n${d.body}`);
  const bad = used.filter((x) => !known.has(x.key)).map((x) => x.key);
  const save = (): void => {
    if (d.name.trim() === "") { setError(t("mailmerge.needName")); return; }
    setError(null);
    dispatch({ type: "mm-template-save", template: { ...d,
      name: d.name.trim() }, what: isNew ? "created" : "edited" });
    toast.show(t("mailmerge.saved"));
    if (isNew) navigate("mailmerge", "t", templateId(state.mmSeq));
  };
  const label = (k: string): string => FIELDS.find((f) => f.key === k)
    ?.label[lang] ?? k;
  return (
    <div className={t0.page}>
      <PageHead title={isNew ? t("mailmerge.newTitle")
        : t("mailmerge.editTitle", { name: d.name })}
      back={{ label: t("mailmerge.back"), href: LIB }}
      actions={isNew ? undefined : (
        <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("mailmerge", "bulk", d.id)}>
          {t("mailmerge.make")}</a>)} />
      <div className={s.split}>
        <Card as="section" container pad="md"
          ariaLabel={t("mailmerge.fBody")}>
          <div className={m.form}>
          <label className={t0.field}>{t("mailmerge.fName")}
            <input value={d.name} onChange={(e) =>
              set({ name: e.target.value })} />
          </label>
          <label className={t0.field}>{t("mailmerge.fCategory")}
            <select value={d.category} onChange={(e) =>
              set({ category: e.target.value as Category })}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{CATEGORY_LABEL[c][lang]}
                </option>))}
            </select>
          </label>
          <label className={t0.field}>{t("mailmerge.fLang")}
            <select value={d.lang} onChange={(e) =>
              set({ lang: e.target.value as Lang })}>
              <option value="en">{t("mailmerge.langEn")}</option>
              <option value="ar">{t("mailmerge.langAr")}</option>
            </select>
          </label>
          <label className={t0.field}>{t("mailmerge.fSigning")}
            <select value={d.signing} onChange={(e) =>
              set({ signing: e.target.value as RequestTypeId })}>
              {signingRows(data).map((r) => (
                <option key={r.type} value={r.type}>{r.label}:{" "}
                  {chainWords(data, state, r.type, t("mailmerge.then"))}
                </option>))}
            </select>
          </label>
          <label className={t0.field}>{t("mailmerge.fHead")}
            <select value={d.letterhead} onChange={(e) =>
              set({ letterhead: e.target.value as Letterhead })}>
              <option value="head-office">{t("mailmerge.headOffice")}
              </option>
              <option value="plain">{t("mailmerge.headPlain")}</option>
            </select>
          </label>
          <label className={t0.field}>{t("mailmerge.fTo")}
            <input value={d.addressee} dir="auto" onChange={(e) =>
              set({ addressee: e.target.value })} />
          </label>
          <label className={t0.field}>{t("mailmerge.fBody")}
            <textarea ref={body} className={s.body} value={d.body}
              dir="auto" onChange={(e) => set({ body: e.target.value })} />
            <small>{t("mailmerge.bodyHint")}</small>
          </label>
          <FieldPicker onPick={insert} />
          <section aria-label={t("mailmerge.used")}>
            <SectionHeader level={3} title={t("mailmerge.used")} />
            {used.length === 0 ? <p className={s.muted}>
              {t("mailmerge.usedNone")}</p> : (
              <ul className={s.muted}>
                {used.map((x) => (<li key={x.key}>{t("mailmerge.usedLine",
                  { field: label(x.key), n: x.count })}</li>))}
              </ul>)}
            {bad.length > 0 && <p className={s.warn} role="alert">
              {t("mailmerge.unknownNow", { keys: bad.join(", ") })}</p>}
          </section>
          {error !== null && <p className={s.warn} role="alert">{error}</p>}
          <p className={s.muted}>{t("mailmerge.sampleNote")}</p>
          <div className={m.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={save}>{t("mailmerge.save")}</button>
          </div>
          </div>
        </Card>
        <Preview tpl={d} />
      </div>
      <PageFoot />
    </div>
  );
}
