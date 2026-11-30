import { useLocale } from "../../i18n/LocaleProvider";
import { useState } from "react";
import { hrefOf } from "../../demo/route";
import b from "../../ui/button.module.css";
import { RowChevron, RowLink } from "../../ui/RowLink";
import { useDeskLite } from "../ctx";
import { TREES } from "../data";
import { Basis, NotAvailable, Page } from "../ui";
import s from "../desk.module.css";
import { answerOf, trail, treeById, walk } from "./model";

/**
 * `#/desk/trees[/<tree>]`: the questions people ask HR most, as short
 * trees. Each answer is read from the company's own leave rules and
 * letter catalogue, so a rule changed in Setup changes the answer. It
 * records nothing and decides nothing; the request form still checks
 * the person's real situation.
 */
export function Trees(p: { rest: string[] }) {
  const [id] = p.rest;
  if (id === undefined) return <List />;
  const tree = treeById(id);
  return tree === undefined ? <NotAvailable /> : <Run id={id} />;
}

function List() {
  const { t } = useLocale();
  return (
    <Page id="trees" title={t("swDesk.treesTitle")}
      state={{ word: t("swW2F.treesQuestionsN",
        { count: String(TREES.length) }) }}
      lede={t("swDesk.treesLede")}>
      <ul className={s.list} aria-label={t("swDesk.treesQuestions")}>
        {TREES.map((t) => (
          <li key={t.id}>
            <RowLink href={hrefOf("desk", "trees", t.id)}
              className={s.card}>
              <span className={s.cardTitle}>{t.title}</span>
              <span className={s.meta}>{t.lede}</span>
              <RowChevron />
            </RowLink>
          </li>))}
      </ul>
      <Basis>{t("swDesk.treesBasis")}</Basis>
    </Page>
  );
}

function Run(p: { id: string }) {
  const { t } = useLocale();
  const c = useDeskLite();
  const tree = treeById(p.id)!;
  const [picks, setPicks] = useState<number[]>([]);
  const step = walk(tree, picks);
  const done = trail(tree, picks);
  return (
    <Page id="trees-run" title={tree.title} lede={tree.lede}
      state={{ word: step.kind === "ask" ? t("swW2F.treesAsking")
        : t("swW2F.treesAnswered") }}
      back={{ label: t("swDesk.treesTitle"),
        href: hrefOf("desk", "trees") }}>
      {done.length > 0 && (
        <ol className={s.choices} aria-label={t("swDesk.treesAnswers")}>
          {done.map((x, i) => (
            <li key={`${x.ask}-${String(i)}`} className={s.meta}>
              {x.ask} {x.answer}</li>))}
        </ol>)}
      {step.kind === "ask" && (
        <section className={s.section} aria-labelledby="trees-q">
          <h2 className={s.h2} id="trees-q">{step.node.ask}</h2>
          <ul className={s.choices}>
            {step.node.options.map((o, i) => (
              <li key={o.label}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => setPicks([...picks, i])}>
                  {o.label}</button>
              </li>))}
          </ul>
        </section>)}
      {step.kind === "end" && <End c={c} end={step.end} />}
      {step.kind === "broken" && <p className={s.muted}>{step.why}</p>}
      {picks.length > 0 && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setPicks(picks.slice(0, -1))}>
            {t("swDesk.treesBack")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setPicks([])}>
            {t("swDesk.treesAgain")}</button>
        </div>)}
    </Page>
  );
}

function End(p: { c: ReturnType<typeof useDeskLite>;
  end: Parameters<typeof answerOf>[1] }) {
  const { t } = useLocale();
  const a = answerOf(p.c, p.end);
  return (
    <section className={s.card} aria-label={t("swDesk.treesAnswer")}>
      <h2 className={s.cardTitle}>{a.title}</h2>
      {a.lines.map((l) => <p key={l} className={s.meta}>{l}</p>)}
      <p className={s.meta}>{t("swDesk.treesSource",
        { source: a.source })}</p>
      {a.link !== null && (
        <div className={s.actions}>
          <a className={`${b.btn} ${b.primary}`} href={a.link.href}>
            {a.link.label}</a>
        </div>)}
    </section>
  );
}
