import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Guide } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { EVERYONE } from "./audience";
import { Frame } from "./IntranetView";
import { AudiencePicker, Notice, useAudienceText } from "./Shared";
import { canWrite, menus, meOf, pageFor, seesAll, today } from "./model";
import { Rich } from "./Rich";
import { currentOf, pageProblem, type PageDraft, type PageVersion }
  from "./state";
import { useSay, type WordKey } from "./words";
import s from "./intranet.module.css";

const PROBLEM: Record<string, WordKey> = Object.fromEntries([
  ["title", "problemTitle"], ["body", "problemBody"],
  ["menu", "problemMenu"], ["audience", "problemAudience"]]);

const KIND: Record<PageVersion["kind"], WordKey> = { created: "vCreated",
  edited: "vEdited", restored: "vRestored" };

/** `#/intranet/pages`: the pages I may open, under their menus. */
export function PageList() {
  const { data, state } = useDemo();
  const { say } = useSay();
  const groups = menus(data, state);
  return (
    <Frame id="net-h" title={say("pagesTitle")} lede={say("pagesLede")}
      tab="pages" actions={canWrite(state.role) ? (
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("intranet", "pages", "new")}>{say("newPage")}</a>
      ) : undefined}>
      {groups.length === 0 ? (
        <div data-testid="net-pages-none">
          <Guide title={say("pagesNone")} why={say("pagesWhy")}
            steps={[say("pagesS1"), say("pagesS2"), say("pagesS3")]} /></div>
      ) : groups.map((g, i) => (
        <div key={g.name} className={s.block} data-testid="net-menu">
          <Card as="section" container labelledBy={`net-menu-${i}`}>
            <div className={s.block}>
              <SectionHeader id={`net-menu-${i}`} title={g.name} />
              <ul className={s.list}>
                {g.pages.map((p) => (
                  <li key={p.id} className={s.line}>
                    <a href={hrefOf("intranet", "pages", p.id)}>
                      {currentOf(p).title}</a>
                  </li>))}
              </ul>
            </div>
          </Card>
        </div>))}
    </Frame>
  );
}

function Gone() {
  const { say } = useSay();
  return (
    <Frame id="net-h" title={say("pagesTitle")} tab="pages"
      back={{ label: say("pagesTitle"), href: hrefOf("intranet",
        "pages") }}>
      <Notice live>{say("notFound")}</Notice>
    </Frame>);
}

function useWho(): (id: string) => string {
  const { data } = useDemo();
  const { lang } = useSay();
  return (id) => data.people.person(id)?.name[lang] ?? id;
}

/** `#/intranet/pages/<id>`: the page as it reads now. */
export function PageView(p: { id: string }) {
  const { data, state } = useDemo();
  const { lang, say } = useSay();
  const who = useWho();
  const audText = useAudienceText();
  const page = pageFor(data, state, p.id);
  if (page === null) return <Gone />;
  const v = currentOf(page);
  return (
    <Frame id="net-h" title={v.title} tab="pages" back={{
      label: say("pagesTitle"), href: hrefOf("intranet", "pages") }}
      actions={(
        <>
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("intranet", "pages", p.id, "history")}>
            {say("history")}</a>
          {canWrite(state.role) && (
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("intranet", "pages", p.id, "edit")}>
              {say("edit")}</a>)}
        </>)}>
      <p className={s.muted}>{say("pageEdited", { n: v.n,
        who: who(v.by), day: formatDate(v.on, lang) })}
        {seesAll(state.role) && ` · ${say("to",
          { who: audText(v.audience) })}`}</p>
      <Card as="section" container>
        <Rich body={v.body} testId="net-page-body" />
      </Card>
    </Frame>
  );
}

/** `#/intranet/pages/new` and `/<id>/edit`: every save is a version. */
export function PageEdit(p: { id: string | null }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { say } = useSay();
  const page = p.id === null ? null : pageFor(data, state, p.id);
  const v = page === null ? null : currentOf(page);
  const [d, setD] = useState<PageDraft>(() => v === null
    ? { title: "", body: "", menu: "", audience: EVERYONE }
    : { title: v.title, body: v.body, menu: v.menu,
      audience: v.audience });
  const [bad, setBad] = useState<string | null>(null);
  if (!canWrite(state.role) || (p.id !== null && page === null)) {
    return <Gone />;
  }
  const set = (x: Partial<PageDraft>): void => setD({ ...d, ...x });
  const known = menus(data, state).map((m) => m.name);
  return (
    <Frame id="net-h" title={p.id === null ? say("newPageTitle")
      : say("editPage")} tab="pages" back={{ label: say("pagesTitle"),
      href: hrefOf("intranet", "pages") }}>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        const why = pageProblem(d);
        setBad(why);
        if (why !== null) return;
        const by = meOf(data, state);
        const on = today(data);
        const was = page === null ? 0 : currentOf(page).n;
        dispatch({ type: "net-page-save", id: p.id, draft: d, on, by });
        if (p.id === null) {
          navigate("intranet", "pages", `page-${state.netSeq}`);
        } else if (v !== null && v.title === d.title.trim() &&
          v.body === d.body.trim() && v.menu === d.menu.trim() &&
          v.audience.kind === d.audience.kind &&
          v.audience.value === d.audience.value) {
          toast.show(say("noChange"));
        } else {
          toast.show(say("savedPage", { n: was + 1 }));
          navigate("intranet", "pages", p.id);
        }
      }}>
        <div className={s.field}>
          <label className={s.label} htmlFor="net-ptitle">
            {say("fTitle")}</label>
          <input id="net-ptitle" className={s.input} value={d.title}
            maxLength={160}
            onChange={(e) => set({ title: e.target.value })} />
        </div>
        <div className={s.field}>
          <label className={s.label} htmlFor="net-pmenu">
            {say("fMenu")}</label>
          <input id="net-pmenu" className={s.input} value={d.menu}
            list="net-menus" maxLength={80} aria-describedby="net-mh"
            onChange={(e) => set({ menu: e.target.value })} />
          <datalist id="net-menus">
            {known.map((m) => <option key={m} value={m} />)}
          </datalist>
          <p id="net-mh" className={s.muted}>{say("fMenuHelp")}</p>
        </div>
        <div className={s.field}>
          <label className={s.label} htmlFor="net-ptext">
            {say("fBody")}</label>
          <textarea id="net-ptext" className={s.area} value={d.body}
            aria-describedby="net-pth"
            onChange={(e) => set({ body: e.target.value })} />
          <p id="net-pth" className={s.muted}>{say("fBodyHelp")}</p>
        </div>
        <AudiencePicker id="net-paud" value={d.audience} disabled={false}
          onChange={(audience) => set({ audience })} />
        {bad !== null && (
          <p className={s.error} role="alert">
            {say(PROBLEM[bad] ?? "problemTitle")}</p>)}
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {p.id === null ? say("createPage") : say("savePage")}</button>
        </div>
      </form>
      <Card as="section" container labelledBy="net-pprev">
        <div className={s.block}>
          <SectionHeader id="net-pprev" title={say("preview")} />
          <Rich body={d.body} testId="net-page-preview" />
        </div>
      </Card>
    </Frame>
  );
}

/** `#/intranet/pages/<id>/history`: versions, newest first. */
export function PageHistory(p: { id: string }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { lang, say } = useSay();
  const who = useWho();
  const page = pageFor(data, state, p.id);
  if (page === null) return <Gone />;
  const now = currentOf(page);
  const list = [...page.versions].reverse();
  return (
    <Frame id="net-h" title={say("historyTitle", { title: now.title })}
      lede={say("historyLede")} tab="pages" back={{ label: now.title,
        href: hrefOf("intranet", "pages", p.id) }}>
      <ul className={s.list} data-testid="net-versions">
        {list.map((v) => (
          <Card as="li" container key={v.n}>
            <div className={s.block}>
              <SectionHeader level={3} title={<>
                {say("vBy", { n: v.n, who: who(v.by),
                  day: formatDate(v.on, lang) })}
                {v.n === now.n && ` · ${say("vNow")}`}</>} />
              <span className={s.muted}>
                {say(KIND[v.kind], { from: v.from ?? 0 })}</span>
              <details>
                <summary className={s.label}>
                  {say("showVersion", { n: v.n })}</summary>
                <p className={s.h2}>{v.title}</p>
                <Rich body={v.body} />
              </details>
              {canWrite(state.role) && v.n !== now.n && (
                <div className={s.row}>
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    onClick={() => {
                      dispatch({ type: "net-page-restore", id: p.id,
                        n: v.n, on: today(data), by: meOf(data, state) });
                      toast.show(say("restored", { n: v.n,
                        m: now.n + 1 }));
                    }}>{say("restore", { n: v.n })}</button>
                </div>)}
            </div>
          </Card>))}
      </ul>
    </Frame>
  );
}
