import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Page, Rules, Tabs } from "./Bits";
import { CLAUSES, TEMPLATES, clauseOf } from "./clauses";
import { countExplain } from "./explain";
import type { Kind } from "./model";
import type { Contracts } from "./useContracts";
import type { WordKey } from "./words";
import s from "./contracts.module.css";

/** `#/contracts/library`: the five templates and the twelve clauses they
 * are made of, as a drafting starting point for the company's own
 * lawyer. Nothing here is advice and none of it is legally checked. */
export function LibraryPage(p: { c: Contracts }) {
  const { c } = p;
  const { say, lang } = c;
  if (!c.canWork) return <Page title={say("na.title")}>
    <p className={s.muted}>{say("na.body")}</p></Page>;
  return (
    <Page title={say("lib.title")}>
      <Tabs at="library" c={c} />
      <p className={s.note} role="note">{say("lib.note")}</p>
      <Rules say={say} ex={countExplain({ say, id: "contracts-library",
        title: say("lib.title"), subject: say("x.subject"),
        summary: say("lib.summary"), items: TEMPLATES.map((t) =>
          t.title[lang]), rules: ["x.r.lib", "x.r.nopost"] })} />
      <h2 className={s.h2}>{say("lib.templates")}</h2>
      <ul className={s.rows}>
        {TEMPLATES.map((t) => (
          <li key={t.id} className={s.row}>
            <div className={s.rowMain}>
              <strong>{t.title[lang]}</strong>
              <span>{t.about[lang]}</span>
              <span className={s.muted}>{say("lib.uses", {
                kind: say(`kind.${t.kind as Kind}` as WordKey),
                n: t.clauses.length, notice: t.noticeDays,
                months: t.months })}</span>
              <span className={s.muted}>{t.clauses.map((x) =>
                clauseOf(x)?.title[lang] ?? x).join(", ")}</span>
            </div>
            <a className={`${b.btn} ${b.primary}`}
              href={hrefOf("contracts", "new", t.id)}>
              {say("lib.start")}</a>
          </li>))}
      </ul>
      <h2 className={s.h2}>{say("lib.clauses")}</h2>
      <ul className={s.rows}>
        {CLAUSES.map((x) => (
          <li key={x.id} className={s.clause}>
            <strong>{x.title[lang]}</strong>
            <span lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
              {x.text[lang]}</span>
            <span className={s.muted}>{say("lib.usedIn", { n:
              TEMPLATES.filter((t) => t.clauses.includes(x.id)).length })}
            </span>
          </li>))}
      </ul>
    </Page>
  );
}
