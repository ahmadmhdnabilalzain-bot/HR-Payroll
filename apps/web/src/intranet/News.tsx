import { useEffect } from "react";
import { Explainable } from "../components/explain/Explain";
import { Guide } from "../ui/templates";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { receiptExplain } from "./explain";
import { Frame } from "./IntranetView";
import { audienceText, Notice } from "./Shared";
import {
  hasRead,
  mayRead,
  meOf,
  myNews,
  peopleNow,
  readers,
  receiptOf,
  seesCount,
  seesWho,
  today,
} from "./model";
import { Rich } from "./Rich";
import type { NewsItem } from "./state";
import { useSay } from "./words";
import s from "./intranet.module.css";

/** `#/intranet`: what is addressed to me, the pinned first. */
export function NewsList() {
  const { data, state } = useDemo();
  const { lang, say } = useSay();
  const me = meOf(data, state);
  const items = myNews(data, state);
  return (
    <Frame id="net-h" title={say("title")} lede={say("lede")} tab="news">
      {items.length === 0 ? (
        <div data-testid="net-news-none">
          <Guide title={say("newsNone")} why={say("newsWhy")}
            steps={[say("newsS1"), say("newsS2"), say("newsS3")]} /></div>
      ) : (
        <Card as="section" container pad="sm">
          <ul className={s.list} data-testid="net-news">
            {items.map((n) => (
              <li key={n.id} className={s.line}>
                <a href={hrefOf("intranet", "news", n.id)}>{n.title}</a>
                <span className={s.lineEnd}>
                  {n.pinned && <StatusChip tone="accent">
                    {say("pinned")}</StatusChip>}{" "}
                  {!hasRead(n, me) && <StatusChip tone="info">
                    {say("unread")}</StatusChip>}{" "}
                  {say("published", { day: formatDate(n.publishOn, lang) })}
                </span>
              </li>))}
          </ul>
        </Card>)}
    </Frame>
  );
}

function Receipt(p: { n: NewsItem }) {
  const { data, state } = useDemo();
  const { lang, say } = useSay();
  if (!seesCount(state.role)) return null;
  const r = receiptOf(data, p.n);
  const who = readers(data, state, p.n);
  return (
    <Card as="section" container labelledBy="net-rcpt">
      <div className={s.block}>
        <p className={s.muted} data-testid="net-receipt">
          <Explainable explanation={receiptExplain(say, p.n.id, r.of,
            r.read)}>{say("readBy", { read: r.read, of: r.of })}
          </Explainable></p>
        {seesWho(state.role) && (
          <>
            <SectionHeader id="net-rcpt" title={say("readerList")} />
            {who.length === 0 ? (
              <p className={s.muted}>{say("readersNone")}</p>
            ) : (
              <ul className={s.list} data-testid="net-readers">
                {who.map((x) => (
                  <li key={x.personId} className={s.line}>
                    {data.people.person(x.personId)?.name[lang] ??
                      x.personId}
                    <span className={s.lineEnd}>
                      {formatDate(x.on, lang)}</span>
                  </li>))}
              </ul>)}
            <p className={s.muted}>{say("receiptsHr")}</p>
          </>)}
      </div>
    </Card>
  );
}

/** `#/intranet/news/<id>`: one item; opening it records the read. */
export function NewsItemPage(p: { id: string }) {
  const { data, state, dispatch } = useDemo();
  const { lang, say } = useSay();
  const n = state.netNews.find((x) => x.id === p.id);
  const me = meOf(data, state);
  const live = n !== undefined && mayRead(data, state, n) &&
    n.status === "published";
  const inside = n !== undefined && live;
  useEffect(() => {
    if (n !== undefined && inside && !hasRead(n, me)) {
      dispatch({ type: "net-news-read", id: n.id, personId: me,
        on: today(data) });
    }
  }, [n, inside, me, dispatch, data]);
  const back = { label: say("title"), href: hrefOf("intranet") };
  if (n === undefined || !mayRead(data, state, n)) {
    return (
      <Frame id="net-h" title={say("title")} tab="news" back={back}>
        <Notice live>{say("notFound")}</Notice>
      </Frame>);
  }
  return (
    <Frame id="net-h" title={n.title} tab="news" back={back}>
      <p className={s.muted}>
        {n.pinned && `${say("pinned")} · `}
        {say("published", { day: formatDate(n.publishOn, lang) })}
        {n.expireOn !== null && ` · ${say("endsOn",
          { day: formatDate(n.expireOn, lang) })}`}
        {" · "}{say("to", { who: audienceText(say, lang, n.audience,
          peopleNow(data)) })}
      </p>
      <Card as="section" container>
        <Rich body={n.body} testId="net-body" />
      </Card>
      <Receipt n={n} />
    </Frame>
  );
}
