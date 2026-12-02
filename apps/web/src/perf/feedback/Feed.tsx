import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { useDemo } from "../../demo/state";
import type { DemoData } from "../../demo/data/types";
import type { Lang } from "../../i18n/types";
import { buttonClass } from "../../ui/Button";
import { Avatar, Card, SectionHeader } from "../../ui/kit";
import { RowLink } from "../../ui/RowLink";
import { Empty, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { inWindow, lastDaysWindow } from "./model";
import { nameOf, valuesOf, viewerOf } from "./common";
import { feedFor, lineManagerOf, type FeedRow } from "./selectors";
import css from "./feedback.module.css";
import { fill, pick, W } from "./words";
import type { FeedbackValue } from "./state";

/**
 * `#/perf-feedback` (your own feed) and `#/perf-feedback/person/<id>`:
 * what a person received and gave, as the viewer may read it. Requests
 * waiting for your reply sit on top of your own feed.
 */
export function Feed(p: { personId: string }) {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const me = viewerOf(state, data);
  const person = data.employees().find((x) => x.id === p.personId);
  if (person === undefined) {
    return <Empty title={pick(W.notFound, lang)} />;
  }
  const self = person.id === me.id;
  const win = lastDaysWindow(data.people.asOf);
  const feed = feedFor(state, person.id, me, lineManagerOf(data));
  const values = valuesOf(state);
  // A stub the viewer cannot read is not counted.
  const inTime = (rows: FeedRow[]) =>
    rows.filter((r) => !r.redacted && inWindow(r.entry.on, win)).length;
  const waiting = self ? state.perfRequests.filter((r) =>
    r.status === "open" && r.askedIds.includes(me.id) &&
    !r.answeredIds.includes(me.id)) : [];
  return (
    <div className={t.page}>
      <PageHead title={self ? pick(W.mine, lang) :
        fill(pick(W.personTitle, lang), { name: person.name[lang] })}
      lede={pick(W.feedLede, lang)}
      actions={<span className={css.tags}>
        <a className={buttonClass("primary")} href="#/perf-feedback/give">
          {pick(W.giveBtn, lang)}</a>
        <a className={buttonClass("secondary")}
          href="#/perf-feedback/ask">{pick(W.askBtn, lang)}</a>
      </span>} />
      <Card informational pad="md">
        <p className={css.why}>
          {fill(pick(W.counts, lang), { r: inTime(feed.received),
            g: inTime(feed.given) })}{" "}
          <strong>{pick(W.why, lang)}: </strong>
          {fill(pick(W.whyLine, lang), { from: formatDate(win.from, lang),
            to: formatDate(win.to, lang) })}
        </p>
      </Card>
      {waiting.length > 0 && (
        <Card as="section" pad="md" container
          ariaLabel={pick(W.waitingTitle, lang)}>
          <SectionHeader level={2} title={pick(W.waitingTitle, lang)} />
          <ul className={css.list}>
            {waiting.map((r) => (
              <li key={r.id}>
                <RowLink href={`#/perf-feedback/reply/${r.id}`}
                  className={css.item}>
                  <p className={css.text}>{fill(pick(W.asked, lang), {
                    name: nameOf(data, r.byId, lang), question: r.question })}
                  </p>
                  <span className={css.link}>{pick(W.replyLink, lang)}</span>
                </RowLink>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <FeedList title={W.received} rows={feed.received} none={W.none}
        data={data} lang={lang} values={values} />
      <FeedList title={W.given} rows={feed.given} none={W.noneGiven}
        data={data} lang={lang} values={values} />
      {!self && (
        <p className={css.muted}>
          <a className={css.link} href={`#/perf-feedback/report/person/${
            person.id}`}>{fill(pick(W.reportPerson, lang),
            { name: person.name[lang] })}</a>
        </p>
      )}
    </div>
  );
}

function FeedList(p: { title: typeof W.received; rows: FeedRow[];
  none: typeof W.none; data: DemoData; lang: Lang;
  values: FeedbackValue[] }) {
  const { lang } = p;
  return (
    <Card as="section" pad="md" container
      ariaLabel={pick(p.title, lang)}>
      <SectionHeader level={2} title={pick(p.title, lang)} />
      {p.rows.length === 0 ? <Empty compact title={pick(p.none, lang)} /> : (
        <ul className={css.list}>
          {p.rows.map((r) => (
            <Entry key={r.entry.id} row={r} data={p.data} lang={lang}
              values={p.values} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function Entry(p: { row: FeedRow; data: DemoData; lang: Lang;
  values: FeedbackValue[] }) {
  const { lang, data } = p;
  const e = p.row.entry;
  const from = nameOf(data, e.fromId, lang);
  const to = nameOf(data, e.toId, lang);
  const head = `${pick(e.kind === "praise" ? W.praise : W.suggestion,
    lang)} - ${formatDate(e.on, lang)}`;
  if (p.row.redacted) {
    return (
      <Card as="li" variant="flat" pad="md" informational>
        <p className={css.meta}>{head}</p>
        <p className={css.muted}>{fill(pick(e.visibility === "private" ?
          W.stub : W.stubShared, lang), { name: to })}</p>
      </Card>
    );
  }
  const names = p.values.filter((v) => e.valueIds.includes(v.id))
    .map((v) => v.name[lang]);
  const goal = e.goalId === null ? null :
    data.okr.seed.objectives.find((o) => o.id === e.goalId)?.title ?? null;
  return (
    <Card as="li" variant="flat" pad="md" container>
      <div className={css.head}>
        <Avatar id={e.fromId} name={from} size={32} />
        <p className={css.meta}>{head}</p>
      </div>
      <p className={css.meta}>
        {fill(pick(W.from, lang), { name: from })}
        {" / "}{fill(pick(W.to, lang), { name: to })}
        {" / "}{pick(e.visibility === "private" ? W.visPrivate :
          W.visManager, lang)}
      </p>
      <p className={css.text}>{e.text}</p>
      {(names.length > 0 || goal !== null) && (
        <p className={css.tags}>
          {names.map((n) => <span key={n}>{n}</span>)}
          {goal !== null && <span>{pick(W.goal, lang)}: {goal}</span>}
        </p>
      )}
      <a className={css.link} href={`#/perf-feedback/report/entry/${e.id}`}>
        {pick(W.reportIt, lang)}</a>
    </Card>
  );
}
