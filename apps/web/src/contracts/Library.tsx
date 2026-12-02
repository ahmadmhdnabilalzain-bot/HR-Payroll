import { hrefOf } from "../demo/route";
import { buttonClass } from "../ui/Button";
import { Block, Note, Page, Rules, Tabs } from "./Bits";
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
      <Note role="note">{say("lib.note")}</Note>
      <Rules say={say} ex={countExplain({ say, id: "contracts-library",
        title: say("lib.title"), subject: say("x.subject"),
        summary: say("lib.summary"), items: TEMPLATES.map((t) =>
          t.title[lang]), rules: ["x.r.lib", "x.r.nopost"] })} />
      <Block id="lib-templates" title={say("lib.templates")}>
        <ul className={s.list}>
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
              <a className={buttonClass("primary")}
                href={hrefOf("contracts", "new", t.id)}>
                {say("lib.start")}</a>
            </li>))}
        </ul>
      </Block>
      <Block id="lib-clauses" title={say("lib.clauses")}>
        <ul className={s.list}>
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
      </Block>
    </Page>
  );
}
