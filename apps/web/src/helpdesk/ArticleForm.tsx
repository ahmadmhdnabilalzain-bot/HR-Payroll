import { useState } from "react";
import b from "../ui/button.module.css";
import { deskHref, Field, Page, Tabs } from "./bits";
import { AUDIENCES } from "./kb-util";
import type { Article, Audience } from "./model";
import { listOf } from "./setup-ui";
import type { Desk } from "./useDesk";
import { pad } from "./util";
import type { WordKey } from "./words";
import { articleOf } from "./world";
import s from "./helpdesk.module.css";
import { Card } from "../ui/kit";

/** New and edit form for a help article. Managers only. */
export function ArticleForm(p: { desk: Desk; id?: string }) {
  const { desk } = p;
  const { say } = desk;
  const old = p.id === undefined ? undefined : articleOf(desk.w, p.id);
  const [titleEn, setTitleEn] = useState(old?.title.en ?? "");
  const [titleAr, setTitleAr] = useState(old?.title.ar ?? "");
  const [bodyEn, setBodyEn] = useState(old?.body.en ?? "");
  const [bodyAr, setBodyAr] = useState(old?.body.ar ?? "");
  const [tags, setTags] = useState(old?.tags.join(", ") ?? "");
  const [aud, setAud] = useState<Audience>(old?.audience ?? "both");
  const [tried, setTried] = useState(false);
  const [saved, setSaved] = useState<{ id: string; pub: boolean } | null>(
    null);
  if (!desk.canManage || (p.id !== undefined && old === undefined)) {
    return (
      <Page title={say("kb.na.title")}>
        <Tabs at="articles" />
        <a className={s.rowLink} href={deskHref("articles")}>
          {say("kb.back")}</a>
      </Page>
    );
  }
  const errors = [...(titleEn.trim() === "" ? [say("kb.err.title")] : []),
    ...(bodyEn.trim() === "" ? [say("kb.err.body")] : [])];
  const save = (published: boolean): void => {
    setTried(true);
    if (errors.length > 0) return;
    const id = old?.id ?? `art-${pad(desk.state.helpdesk.next.article)}`;
    const article: Article = { id: old?.id ?? "", title: { en: titleEn,
      ar: titleAr }, body: { en: bodyEn, ar: bodyAr }, tags: listOf(tags),
    audience: aud, published, views: old?.views ?? 0,
    helpful: old?.helpful ?? 0, notHelpful: old?.notHelpful ?? 0,
    updatedOn: old?.updatedOn ?? "" };
    desk.act({ type: "hd-article-save", article, by: desk.me,
      at: desk.now });
    setSaved({ id, pub: published });
  };
  return (
    <Page title={say(old === undefined ? "kb.form.new" : "kb.form.edit")}>
      <Tabs at="articles" />
      <form className={s.form} noValidate
        onSubmit={(e) => e.preventDefault()}>
        <div className={s.grid2}>
          <Field label={say("kb.f.titleEn")}>
            <input value={titleEn} dir="ltr"
              onChange={(e) => setTitleEn(e.target.value)} /></Field>
          <Field label={say("kb.f.titleAr")}>
            <input value={titleAr} dir="rtl"
              onChange={(e) => setTitleAr(e.target.value)} /></Field>
          <Field label={say("kb.f.bodyEn")}>
            <textarea value={bodyEn} dir="ltr"
              onChange={(e) => setBodyEn(e.target.value)} /></Field>
          <Field label={say("kb.f.bodyAr")}>
            <textarea value={bodyAr} dir="rtl"
              onChange={(e) => setBodyAr(e.target.value)} /></Field>
        </div>
        <Field label={say("kb.f.tags")}>
          <input value={tags}
            onChange={(e) => setTags(e.target.value)} /></Field>
        <Field label={say("kb.f.audience")}>
          <select value={aud}
            onChange={(e) => setAud(e.target.value as Audience)}>
            {AUDIENCES.map((a) => <option key={a} value={a}>
              {say(`kb.aud.${a}` as WordKey)}</option>)}
          </select></Field>
        {tried && errors.length > 0 ? <Card pad="none" container>
          <div className={s.panel}
          role="alert"><strong>{say("kb.err.head")}</strong>
          <ul className={s.steps}>{errors.map((e) => <li key={e}>{e}</li>)}
          </ul></div></Card> : null}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => save(false)}>{say("kb.save.draft")}</button>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => save(true)}>{say("kb.save.publish")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={deskHref("articles")}>{say("kb.cancel")}</a>
        </div>
      </form>
      {saved === null ? null : <Card pad="none" container>
        <p role="status" className={s.panel}>
        {say(saved.pub ? "kb.saved.published" : "kb.saved.draft")}{" "}
        <a className={s.rowLink} href={deskHref("articles", saved.id)}>
          {say("kb.open")}</a></p></Card>}
    </Page>
  );
}
