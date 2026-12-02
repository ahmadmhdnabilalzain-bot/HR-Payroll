import { useState } from "react";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { deskHref, Empty, Field, Page, Tabs } from "./bits";
import { AUDIENCES, matches, mayRead, pick } from "./kb-util";
import type { Article, Audience } from "./model";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import { articleOf } from "./world";
import s from "./helpdesk.module.css";

export { ArticleForm } from "./ArticleForm";

const audName = (desk: Desk, a: Audience): string =>
  desk.say(`kb.aud.${a}` as WordKey);

function Votes(p: { desk: Desk; a: Article }) {
  const { a, desk } = p;
  const t = a.helpful + a.notHelpful;
  return <span>{t === 0 ? desk.say("kb.noVotes")
    : desk.say("kb.votes", { h: a.helpful, t })}</span>;
}

function Row(p: { desk: Desk; a: Article }) {
  const { a, desk } = p;
  return (
    <li className={s.item}>
      <div className={s.itemMain}>
        <a className={s.rowLink} href={deskHref("articles", a.id)}>
          {pick(desk, a.title).text}</a>
        <span className={s.muted}>
          {a.tags.join(", ")}</span>
        <span className={s.when}>
          <Votes desk={desk} a={a} /> · {desk.say("kb.updated",
            { on: desk.day(a.updatedOn) })}</span>
      </div>
      <div className={s.actions}>
        {a.published ? null : <StatusChip tone="neutral">
          {desk.say("kb.draft")}</StatusChip>}
        <span className={s.tag}>{audName(desk, a.audience)}</span>
      </div>
    </li>
  );
}

/** The help articles: open to every seat, filtered by seat. */
export function ArticleList(p: { desk: Desk }) {
  const { desk } = p;
  const { say } = desk;
  const [q, setQ] = useState("");
  const [aud, setAud] = useState<"" | Audience>("");
  const opts = AUDIENCES.filter((a) => !desk.isRequester ||
    a !== "customers");
  const rows = desk.w.articles.filter((a) => mayRead(desk, a) &&
    (aud === "" || a.audience === aud) && matches(desk, a, q))
    .sort((x, y) => x.updatedOn < y.updatedOn ? 1
      : x.updatedOn > y.updatedOn ? -1 : x.id < y.id ? -1 : 1);
  return (
    <Page title={say("kb.title")} actions={desk.canManage
      ? <a className={`${b.btn} ${b.primary}`}
        href={deskHref("articles", "new")}>{say("kb.new")}</a> : null}>
      <Tabs at="articles" />
      <p className={s.muted}>{say("kb.intro")}</p>
      <Card container pad="md">
      <div className={s.grid2}>
        <Field label={say("kb.search")}>
          <input type="search" value={q}
            onChange={(e) => setQ(e.target.value)} /></Field>
        <Field label={say("kb.audience")}>
          <select value={aud}
            onChange={(e) => setAud(e.target.value as "" | Audience)}>
            <option value="">{say("kb.aud.all")}</option>
            {opts.map((a) => <option key={a} value={a}>
              {audName(desk, a)}</option>)}
          </select></Field>
      </div>
      </Card>
      <Card as="section" ariaLabel={say("kb.title")} pad="md">
      <p className={s.muted} role="status">
        {say("kb.count", { n: rows.length })}</p>
      {rows.length === 0 ? <Empty text={say("kb.none")} />
        : <ul className={s.list}>
          {rows.map((a) => <Row key={a.id} desk={desk} a={a} />)}</ul>}
      </Card>
    </Page>
  );
}

/** One article: its text, a helpful vote, and the manager's controls. */
export function ArticlePage(p: { desk: Desk; id: string }) {
  const { desk } = p;
  const { say } = desk;
  const [voted, setVoted] = useState(false);
  const a = articleOf(desk.w, p.id);
  if (a === undefined || !mayRead(desk, a)) {
    return (
      <Page title={say("kb.na.title")}>
        <Tabs at="articles" />
        <p className={s.muted}>{say("kb.na.body")}</p>
        <a className={s.rowLink} href={deskHref("articles")}>
          {say("kb.back")}</a>
      </Page>
    );
  }
  const body = pick(desk, a.body);
  const vote = (helpful: boolean): void => {
    desk.act({ type: "hd-article-vote", id: a.id, helpful, by: desk.me,
      at: desk.now });
    setVoted(true);
  };
  return (
    <Page title={pick(desk, a.title).text} actions={desk.canManage
      ? <div className={s.actions}>
        <a className={`${b.btn} ${b.secondary}`}
          href={deskHref("articles", a.id, "edit")}>{say("kb.edit")}</a>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => desk.act({ type: "hd-article-publish", id: a.id,
            published: !a.published, by: desk.me, at: desk.now })}>
          {say(a.published ? "kb.unpublish" : "kb.publish")}</button>
      </div> : null}>
      <Tabs at="articles" />
      <p className={s.muted}>
        <a className={s.rowLink} href={deskHref("articles")}>
          {say("kb.back")}</a></p>
      <div className={s.actions}>
        {a.published ? null : <StatusChip tone="neutral">
          {say("kb.draft")}</StatusChip>}
        <span className={s.tag}>{audName(desk, a.audience)}</span>
        <span className={s.muted}>{say("kb.updated",
          { on: desk.day(a.updatedOn) })} · {say("kb.views",
          { n: a.views })}</span>
      </div>
      {body.other ? <p className={s.honest}>{say("kb.other")}</p> : null}
      <Card as="article" pad="md">
        {body.text.split("\n").filter((l) => l.trim() !== "").map(
          (l, i) => <p key={i}>{l}</p>)}
      </Card>
      {a.tags.length === 0 ? null : <p className={s.muted}>
        {say("kb.tags")}: {a.tags.join(", ")}</p>}
      {a.published ? <Card as="section" container pad="md"
        ariaLabel={say("kb.ask")}>
        <SectionHeader level={2} title={say("kb.ask")} />
        {voted ? <p role="status">{say("kb.thanks")}</p>
          : <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => vote(true)}>{say("kb.yes")}</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => vote(false)}>{say("kb.no")}</button>
          </div>}
        <span className={s.muted}><Votes desk={desk} a={a} /></span>
      </Card> : null}
    </Page>
  );
}
