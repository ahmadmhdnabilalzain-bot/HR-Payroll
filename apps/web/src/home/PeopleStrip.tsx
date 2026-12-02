import { Suspense, type MouseEvent, type ReactNode } from "react";
import { Explainable } from "../components/explain";
import type { Explanation } from "../components/explain/types";
import { waitingList } from "../demo/approvals";
import { useLiveExplain } from "../demo/live-explain-load";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { offOn, requestRows } from "../demo/time-off";
import { Count } from "../ui/Count";
import { useRunDetail } from "../demo/useRunDetail";
import { formatDayMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Avatar } from "../ui/Avatar";
import { Card as KitCard } from "../ui/kit/Card";
import { showDecisions } from "./Approvals";
import s from "./PeopleStrip.module.css";

/** Days ahead the leave card looks, today included. */
const DAYS = 7;
/** Dots drawn per day before "+n". */
const DOTS = 4;
/** Faces shown before "+n". */
const FACES = 4;

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * The company at a glance, drawn from the data: the nationality split
 * (headcount only, from the package's own nationality count), who is
 * off over the next seven days (a dot per person per day), the nearest
 * expiring documents by name and date, and the faces of whoever waits
 * for an approval. Each card links to the view that holds the rest.
 * Every card reads the same way: the figure and its label, one picture
 * under them at one y, and a footnote line on one baseline at the
 * bottom. The expiring and waiting counts open how they are counted
 * (the dotted rule); that working loads as its own chunk, and until
 * then the numbers show plain.
 */
export function PeopleStrip() {
  return (
    <Suspense fallback={<Strip />}>
      <Explained />
    </Suspense>
  );
}

function Explained() {
  const live = useLiveExplain();
  const { scope } = useRunDetail();
  const { data } = useDemo();
  const docs = soonDocs(data.documents());
  const open = useOpen();
  return (
    <Strip docsWhy={live.docsExplain(data, docs, "Documents expiring soon",
      `ends within ${SOON} days or has already ended`, scope)}
    waitingWhy={live.waitingExplain(data, open, scope)} />
  );
}

function Strip(p: { docsWhy?: Explanation; waitingWhy?: Explanation }) {
  return (
    <ul className={s.strip}>
      <Nationals />
      <LeaveWeek />
      <Expiring why={p.docsWhy} />
      <Waiting why={p.waitingWhy} />
    </ul>
  );
}

/** Documents counted as expiring: within 30 days, or already ended. */
const SOON = 30;
function soonDocs<T extends { daysLeft: number }>(docs: readonly T[]): T[] {
  return docs.filter((d) => d.daysLeft <= SOON);
}

/** What waits for a decision, as the inbox below lists it. */
function useOpen() {
  const { data, state } = useDemo();
  return waitingList(data, state);
}

/**
 * One card: the whole card is its link (the label's link stretches
 * over it), and a figure with a working is its own button above it.
 */
function Card(p: { href: string; label: string; value: number;
  children: ReactNode; onClick?(e: MouseEvent): void;
  why?: Explanation | undefined;
  /** Said instead of a 0 when there is nothing to count. */
  none?: string | undefined }) {
  return (
    <li data-card-box="">
      <KitCard container pad="md" className={s.card}>
        <span className={s.head}>
          {p.none !== undefined && p.value === 0
            ? <span className={s.none}>{p.none}</span>
            : (
              <span className={`${s.value} tabular`}>
                <Explainable explanation={p.why} className={s.why}>
                  <Count value={p.value} />
                </Explainable>
              </span>
            )}
          <a className={s.label} href={p.href} onClick={p.onClick}
            data-card="">
            {p.label}</a>
        </span>
        {p.children}
      </KitCard>
    </li>
  );
}

function Nationals() {
  const { t } = useLocale();
  const { data } = useDemo();
  const n = data.papers.nationalities();
  const share = n.headcount > 0 ? n.uaeNationals / n.headcount : 0;
  return (
    <Card href={hrefOf("reports", "nationality")} value={n.uaeNationals}
      label={t("home.cardNationals", { total: n.headcount })}>
      <span className={s.split} aria-hidden="true">
        <span style={{ flexGrow: share }} />
        <span style={{ flexGrow: 1 - share }} />
      </span>
      <span className={s.sub}>{t("home.cardNationalsSub")}</span>
    </Card>
  );
}

function LeaveWeek() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const rows = requestRows(data, state);
  const asOf = data.payCalendar().asOf;
  const days = Array.from({ length: DAYS }, (_, i) => {
    const date = addDays(asOf, i);
    return { date, off: offOn(rows, date) };
  });
  const people = new Set(days.flatMap((d) => d.off.map((r) =>
    r.employeeId)));
  const last = days.at(-1)?.date ?? asOf;
  const next = rows.filter((r) => (r.state === "booked" ||
    r.state === "waiting") && r.startDate > last)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  const wd = new Intl.DateTimeFormat(lang === "ar" ? "ar-AE" : "en-GB",
    { timeZone: "UTC", weekday: "narrow" });
  return (
    <Card href={hrefOf("time-off")} value={people.size}
      label={t("home.cardLeave")} none={t("home.nobodyOff")}>
      <span className={s.week} aria-hidden="true" hidden={people.size === 0}>
        {days.map((d) => (
          <span key={d.date} className={s.day}
            data-weekend={[0, 6].includes(new Date(`${d.date}T00:00:00Z`)
              .getUTCDay())}>
            <span className={s.dots}>
              {d.off.slice(0, DOTS).map((r) => (
                <span key={r.id} className={s.dot}
                  data-state={r.state} />
              ))}
            </span>
            <span className={s.wd}>
              {wd.format(new Date(`${d.date}T00:00:00Z`))}
            </span>
          </span>
        ))}
      </span>
      <span className="visually-hidden">
        {days.map((d) => `${formatDayMonth(d.date, lang)}: ` +
          `${d.off.length}`).join(", ")}
      </span>
      {next !== undefined && (
        <a className={`${s.sub} ${s.above}`}
          href={hrefOf("people", next.employeeId)}>
          {t("home.cardLeaveNext", { name: data.employee(next.employeeId)
            .name[lang], date: formatDayMonth(next.startDate, lang) })}
        </a>
      )}
    </Card>
  );
}

function Expiring(p: { why?: Explanation | undefined }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const docs = [...data.documents()].sort((a, b) => a.daysLeft -
    b.daysLeft);
  const soon = soonDocs(docs).length;
  const [first, then] = docs;
  return (
    <Card href={hrefOf("reports", "documents")} value={soon}
      label={t("home.cardDocs")} why={p.why}>
      {first !== undefined && (
        // The person and their paper: their documents.
        <a className={`${s.doc} ${s.above}`} href={hrefOf("people",
          "files", "documents", first.employeeId)}>
          <span className={s.who}>
            {data.employee(first.employeeId).name[lang]}</span>
          <span className={s.when}>
            {first.kind[lang]}, {formatDayMonth(first.expiresOn, lang)}
          </span>
        </a>
      )}
      {then !== undefined && (
        <a className={`${s.sub} ${s.above}`} href={hrefOf("people",
          "files", "documents", then.employeeId)}>
          {t("home.cardDocsNext", { name: data.employee(then.employeeId)
            .name[lang], date: formatDayMonth(then.expiresOn, lang) })}
        </a>
      )}
    </Card>
  );
}

function Waiting(p: { why?: Explanation | undefined }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const open = useOpen();
  const ids = [...new Set(open.map((a) => a.employeeId ?? a.makerId))];
  const names = ids.map((id) => data.employee(id).name[lang]);
  const show = (e: MouseEvent): void => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    // Decisions comes into view, is marked and takes the focus.
    showDecisions();
  };
  return (
    <Card href="#approvals-title" value={open.length}
      label={t("home.cardWaiting")} why={p.why} onClick={show}>
      <span className={s.faces}>
        {ids.slice(0, FACES).map((id, i) => (
          // Each face opens that person, above the card's own link.
          <a key={id} className={`${s.faceLink} ${s.above}`}
            href={hrefOf("people", id)}>
            <Avatar id={id} name={names[i] ?? ""} className={s.face} />
            <span className="visually-hidden">{names[i] ?? ""}</span>
          </a>
        ))}
        {ids.length > FACES && (
          <a className={`${s.more} ${s.above}`} href="#approvals-title"
            onClick={show}>+{ids.length - FACES}</a>
        )}
      </span>
      <span className={s.sub}>
        {ids.slice(0, 2).map((id, i) => (
          <span key={id}>{i > 0 ? ", " : ""}
            <a className={s.above} href={hrefOf("people", id)}>
              {names[i] ?? ""}</a></span>
        ))}
        {names.length > 2 && (
          <>{" "}<a className={s.above} href="#approvals-title"
            onClick={show}>+{names.length - 2}</a></>
        )}
      </span>
    </Card>
  );
}
