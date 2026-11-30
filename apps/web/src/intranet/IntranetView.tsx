import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import type { ViewProps } from "../kernel/ui";
import { PageFoot, PageHead } from "../ui/templates";
import { Directory } from "./Directory";
import { MyEntry } from "./MyEntry";
import { Manage, NewsEdit } from "./Manage";
import { NewsItemPage, NewsList } from "./News";
import { PageEdit, PageHistory, PageList, PageView } from "./Pages";
import { seesAll } from "./model";
import { useSay } from "./words";
import s from "./intranet.module.css";

/**
 * `#/intranet`: company news, pages and the directory.
 *
 *   #/intranet                       the news addressed to me
 *   #/intranet/news/<id>             one item
 *   #/intranet/pages                 pages by menu
 *   #/intranet/pages/new             HR: a new page
 *   #/intranet/pages/<id>            one page; /edit and /history
 *   #/intranet/directory             the people directory
 *   #/intranet/me                    my entry (hide my phone)
 *   #/intranet/manage                HR and the GM: all news
 *   #/intranet/manage/new | <id>     HR: write or edit an item
 */
export function Tabs(p: { current: string }) {
  const { state } = useDemo();
  const { say } = useSay();
  const tabs: [string, string, string[]][] = [
    ["news", say("tabNews"), []],
    ["pages", say("tabPages"), ["pages"]],
    ["directory", say("tabDirectory"), ["directory"]],
    ["me", say("tabMine"), ["me"]]];
  if (seesAll(state.role)) {
    tabs.push(["manage", say("tabManage"), ["manage"]]);
  }
  return (
    <nav aria-label={say("tabsLabel")}>
      <ul className={s.tabs}>
        {tabs.map(([id, label, rest]) => (
          <li key={id}>
            <a href={hrefOf("intranet", ...rest)}
              {...(p.current === id ? { "aria-current": "page" as const }
                : {})}>{label}</a>
          </li>))}
      </ul>
    </nav>
  );
}

export function Frame(p: { id: string; title: string; lede?: string;
  tab: string; back?: { label: string; href: string };
  actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby={p.id}>
      <PageHead id={p.id} title={p.title} lede={p.lede}
        back={p.back} actions={p.actions} />
      <Tabs current={p.tab} />
      {p.children}
      <PageFoot />
    </section>
  );
}

export function IntranetView(p: ViewProps) {
  const [page, id, more] = p.rest;
  switch (page) {
    case undefined: return <NewsList />;
    case "news": return <NewsItemPage key={id} id={id ?? ""} />;
    case "directory": return <Directory />;
    case "me": return <MyEntry />;
    case "manage":
      return id === undefined ? <Manage />
        : <NewsEdit key={id} id={id === "new" ? null : id} />;
    case "pages":
      if (id === undefined) return <PageList />;
      if (id === "new") return <PageEdit key="new" id={null} />;
      if (more === "edit") return <PageEdit key={id} id={id} />;
      if (more === "history") return <PageHistory key={id} id={id} />;
      return <PageView key={id} id={id} />;
    default: return <NewsList />;
  }
}
