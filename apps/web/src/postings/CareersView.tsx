import { useLocale } from "../i18n/LocaleProvider";
import { formatDate } from "../i18n/format";
import { Card } from "../ui/kit";
import b from "../ui/button.module.css";
import { useDemo } from "../demo/state";
import type { ViewProps } from "../kernel/ui";
import { ApplyForm } from "./ApplyForm";
import { careersHref, vacancies, vacancyOf, type Vacancy } from "./careers";
import s from "./postings.module.css";

/**
 * The public career page: `#/careers` lists the open vacancies and
 * `#/careers/<requisition>` shows one with its application form. It
 * opens without a sign-in, outside the signed-in shell (App.tsx), and
 * shows the job post only: no pay, no names of staff, no budget.
 */
export function CareersView(p: ViewProps) {
  const { t, lang, setLang } = useLocale();
  const { data, state } = useDemo();
  const company = data.companyName[lang];
  const key = p.rest[0];
  const one = key === undefined ? null : vacancyOf(data, state, key);
  return (
    <div className={s.public}>
      <header className={s.bar}>
        <span className={s.company}>{company}</span>
        <div className={s.row} role="group"
          aria-label={t("postings.langLabel")}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            aria-pressed={lang === "en"} lang="en"
            // i18n-ok: a language is named in its own language
            onClick={() => setLang("en")}>English</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            aria-pressed={lang === "ar"} lang="ar"
            onClick={() => setLang("ar")}>العربية</button>
        </div>
      </header>
      <main className={s.body}>
        {key === undefined ? <List list={vacancies(data, state)} />
          : one === null ? <Missing /> : <Detail v={one} company={company} />}
        <p className={s.quiet}>{t("postings.demoNote")}</p>
      </main>
    </div>
  );
}

function List(p: { list: Vacancy[] }) {
  const { t, lang } = useLocale();
  const { data } = useDemo();
  return (
    <>
      <h1>{t("postings.careersTitle", { company: data.companyName[lang] })}
      </h1>
      <p>{t("postings.careersLede")}</p>
      {p.list.length === 0 ? <p>{t("postings.careersEmpty")}</p> : (
        <ul className={s.jobs} aria-label={t("postings.careersList")}>
          {p.list.map((v) => (
            <Card as="li" key={v.key} pad="md" container className={s.job}>
              <div>
                <div className={s.jobTitle}>{v.title}</div>
                <div className={s.quiet}>{v.departmentText}, {v.place}
                  {v.post.closing !== "" && `. ${t("postings.closes",
                    { date: formatDate(v.post.closing, lang) })}`}</div>
              </div>
              <a className={`${b.btn} ${b.secondary}`}
                href={careersHref(v.key)} aria-label={t("postings.viewLabel",
                  { role: v.title })}>{t("postings.view")}</a>
            </Card>))}
        </ul>)}
    </>
  );
}

function Missing() {
  const { t } = useLocale();
  return (
    <>
      <h1>{t("postings.notOpen")}</h1>
      <p><a className={s.link} href={careersHref()}>
        {t("postings.allPositions")}</a></p>
    </>
  );
}

function Detail(p: { v: Vacancy; company: string }) {
  const { t, lang } = useLocale();
  const { post } = p.v;
  const block = (title: string, lines: readonly string[]) => lines.length
    === 0 ? null : (
      <div className={s.block}>
        <h2 className={s.h2}>{title}</h2>
        <ul className={s.list}>{lines.map((x) => <li key={x}>{x}</li>)}</ul>
      </div>);
  return (
    <>
      <p><a className={s.link} href={careersHref()}>
        {t("postings.allPositions")}</a></p>
      <h1>{p.v.title}</h1>
      <p className={s.quiet}>{p.v.departmentText}, {p.v.place}
        {post.closing !== "" && `. ${t("postings.closes",
          { date: formatDate(post.closing, lang) })}`}</p>
      {post.summary !== "" && <div className={s.block}>
        <h2 className={s.h2}>{t("postings.summary")}</h2>
        <p>{post.summary}</p></div>}
      {block(t("postings.duties"), post.duties)}
      {block(t("postings.mustHave"), post.mustHave)}
      {block(t("postings.niceToHave"), post.niceToHave)}
      <ApplyForm v={p.v} company={p.company} />
    </>
  );
}
