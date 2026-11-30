import { useEffect, useMemo, useRef, useState } from "react";
import { reducedMotion } from "../demo/motion";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import {
  annualNow,
  canSeePay,
  personFor,
  requestRows,
  visibleIds,
} from "../demo/time-off";
import { formatDayMonth, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { AskField } from "../shell/AskField";
import { Drawer } from "../ui/Drawer";
import { Avatar } from "../ui/Avatar";
import { Icon } from "../ui/Icon";
import { Money } from "../ui/Money";
import { PageHeader } from "../ui/templates/PageHeader";
import b from "../ui/button.module.css";
import { attentionIds } from "./attention";
import { filterPeople } from "./filter";
import { HistoryList } from "./PeopleHistory";
import { statusWord } from "./words";
import { dayCountText } from "./words";
import s from "./PeopleWorkspace.module.css";

type View = "all" | "needs" | "joining" | "leavers";
type Tab = "overview" | "pay" | "time" | "documents";
const TABS: Tab[] = ["overview", "pay", "time", "documents"];

/**
 * People as a workspace (design D): the list on one side, the selected
 * person's record on the other, so stepping through people never
 * leaves the page. Saved views are tabs with counts; J and K step the
 * list, Enter opens the full record, H opens the history drawer (old
 * and new values with who signed them off). The full table and the
 * department lists stay one link away.
 */
export function PeopleWorkspace() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [hist, setHist] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const record = useRef<HTMLElement>(null);
  const asOf = data.people.asOf;
  const mine = useMemo(() => {
    const ids = new Set(visibleIds(data, state));
    return data.people.people().filter((x) => ids.has(x.id));
  }, [data, state]);
  const needs = attentionIds(data, state);
  const views: Record<View, (id: string) => boolean> = {
    all: () => true,
    needs: (id) => needs.has(id),
    joining: (id) => (data.people.person(id)?.joinedOn ?? "") > asOf,
    leavers: (id) => data.people.person(id)?.status === "left",
  };
  const n = (v: View): number => mine.filter((x) => views[v](x.id)).length;
  const rows = filterPeople(mine, query, null)
    .filter((x) => views[view](x.id));
  const at = Math.max(rows.findIndex((x) => x.id === picked), 0);
  const cur = rows[at] ?? null;
  const step = (d: 1 | -1): void => {
    const next = rows[Math.min(Math.max(at + d, 0), rows.length - 1)];
    if (next !== undefined) setPicked(next.id);
  };
  // J and K step the list, H opens the history; never while typing.
  useEffect(() => {
    const on = (e: KeyboardEvent): void => {
      const el = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (el !== null && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) {
        return;
      }
      if (e.key === "j") step(1);
      else if (e.key === "k") step(-1);
      else if (e.key === "h" && cur !== null) setHist((v) => !v);
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  });
  // The selected row stays in view as J and K move.
  useEffect(() => {
    const row = list.current?.querySelector("[aria-selected='true']");
    if (typeof row?.scrollIntoView === "function") {
      row.scrollIntoView({ block: "nearest" });
    }
  }, [cur?.id]);
  const label: Record<View, string> = { all: t("people.wsAll"),
    needs: t("people.wsNeeds"), joining: t("people.wsJoining"),
    leavers: t("people.wsLeavers") };
  const team = state.role === "manager";
  return (
    <div className={s.page}>
      <section className={s.listPane} aria-labelledby="ws-title">
        <header className={s.listHead}>
          <h1 id="ws-title" className={s.title}>
            {team ? t("people.titleTeam") : t("people.title")}
            <span className={s.count}>
              {formatNumber(mine.length, lang)}</span>
          </h1>
          {state.role === "hr" && (
            <a className={`${b.btn} ${b.primary}`}
              href={hrefOf("people", "more")}>
              {t("people.addEmployee")}
            </a>
          )}
        </header>
        <div role="tablist" aria-label={t("people.wsViews")}
          className={s.views}>
          {(Object.keys(views) as View[]).map((v) => (
            <button key={v} type="button" role="tab"
              aria-selected={view === v} className={s.view}
              onClick={() => setView(v)}>
              {label[v]}{" "}
              <span className={s.muted}>{formatNumber(n(v), lang)}</span>
            </button>
          ))}
        </div>
        <input type="search" className={s.search} value={query}
          aria-label={t("people.searchPlaceholder")}
          placeholder={t("people.searchPlaceholder")}
          onChange={(e) => setQuery(e.target.value)} />
        {rows.length === 0 ? (
          <div className={s.empty}>
            <h2 className={s.emptyTitle}>{t("people.wsNone")}</h2>
            <p className={s.muted}>{t("people.wsNoneHint",
              { count: formatNumber(mine.length, lang) })}</p>
          </div>
        ) : (
          <ul ref={list} className={s.rows} role="listbox"
            aria-label={t("people.title")}>
            {rows.map((x) => (
              <li key={x.id} role="presentation">
                <button type="button" className={s.row} role="option"
                  aria-selected={cur?.id === x.id}
                  onClick={() => {
                    setPicked(x.id);
                    // One column on a phone: bring the record up.
                    if (matchMedia("(max-width: 900px)").matches) {
                      record.current?.scrollIntoView({
                        behavior: reducedMotion() ? "auto" : "smooth",
                        block: "start" });
                    }
                  }}>
                  <Avatar id={x.id} name={x.name.en} />
                  <span className={s.who}>
                    <span className={s.name}>{x.name[lang]}</span>
                    <span className={s.muted}>{x.department[lang]}</span>
                  </span>
                  <span className={s.status}>
                    {needs.has(x.id) ? t("people.segAttentionShort")
                      : x.status === "active" ? t("people.wsActive")
                        : statusWord(x, t)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <a className={s.tableLink} href={hrefOf("people", "table")}>
          {t("people.wsTable")}
        </a>
      </section>
      <section ref={record} className={s.record} aria-live="polite">
        {cur === null ? null : (
          <Record id={cur.id} tab={tab} onTab={setTab}
            onHistory={() => setHist(true)} />
        )}
      </section>
      <Drawer open={hist && cur !== null} onClose={() => setHist(false)}
        title={t("people.wsHistory")}>
        {cur !== null && <HistoryList personId={cur.id} />}
      </Drawer>
    </div>
  );
}

function Record(p: { id: string; tab: Tab; onTab(t: Tab): void;
  onHistory(): void }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const x = data.people.person(p.id);
  if (x === null) return null;
  const pay = canSeePay(data, state, x.id);
  const slip = pay ? data.people.payslip(x.id) : null;
  const balance = annualNow(data, state, x.id);
  const mine = requestRows(data, state).filter((r) => r.employeeId === x.id);
  const docs = data.documents().filter((d) => d.employeeId === x.id);
  const me = personFor(data, state.role) === x.id;
  const tabs = TABS.filter((v) => v !== "pay" || pay);
  return (
    <>
      <PageHeader crumbs={[{ label: t("people.title"),
        href: hrefOf("people") }]} title={x.name[lang]}
      {...needsWord(x.id, state, data, t)}
      actions={<>
        <button type="button" className={`${b.btn} ${b.icon}`}
          aria-label={t("people.wsHistory")} onClick={p.onHistory}>
          <Icon name="undo" size={20} />
        </button>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("people", x.id)}>{t("people.wsOpen")}</a>
      </>} />
      <p className={s.lede}>{x.role[lang]}, {x.department[lang]}</p>
      <dl className={s.facts}>
        <div><dt>{t("people.wsJoined")}</dt>
          <dd>{formatDayMonth(x.joinedOn, lang)} {x.joinedOn.slice(0, 4)}</dd>
        </div>
        <div><dt>{t("people.wsLeave")}</dt>
          <dd>{balance === null ? t("timeoff.notJoined")
            : dayCountText(balance.availableDays, t, lang)}</dd></div>
        {slip !== null && slip !== undefined && (
          <div><dt>{t("people.wsNextPay")}</dt>
            <dd><Money value={slip.netFils} size="md" /></dd></div>
        )}
      </dl>
      <div role="tablist" aria-label={t("people.wsRecord")}
        className={s.tabs}>
        {tabs.map((v) => (
          <button key={v} type="button" role="tab" aria-selected={p.tab === v}
            className={s.tab} onClick={() => p.onTab(v)}>
            {t(`people.wsTab_${v}`)}
          </button>
        ))}
      </div>
      <div role="tabpanel" className={s.panel}>
        {p.tab === "overview" && (
          <dl className={s.rowsList}>
            <div><dt>{t("people.wsEmail")}</dt><dd>{x.email}</dd></div>
            <div><dt>{t("people.wsBranch")}</dt>
              <dd>{x.branch[lang]}</dd></div>
            <div><dt>{t("people.wsNumber")}</dt><dd>{x.number}</dd></div>
          </dl>
        )}
        {p.tab === "pay" && slip !== null && slip !== undefined && (
          <dl className={s.rowsList}>
            {slip.lines.filter((l) => l.group === "earning").map((l) => (
              <div key={l.traceId}><dt>{l.engineLabel}</dt>
                <dd><Money value={l.amountFils} size="md" /></dd></div>
            ))}
            <div className={s.sum}><dt>{t("people.wsNet")}</dt>
              <dd><Money value={slip.netFils} size="md" /></dd></div>
          </dl>
        )}
        {p.tab === "time" && (
          <ul className={s.plain}>
            {mine.length === 0 ? <li>{t("timeoff.requestsEmpty")}</li>
              : mine.map((r) => (
                <li key={r.id}>{formatDayMonth(r.startDate, lang)}
                  {" – "}{formatDayMonth(r.endDate, lang)}
                  {", "}{r.state}</li>))}
          </ul>
        )}
        {p.tab === "documents" && (
          <ul className={s.plain}>
            {docs.length === 0 ? <li>{t("people.wsNoDocs")}</li>
              : docs.map((d) => (
                <li key={d.id}>{d.kind[lang]}{": "}
                  {formatDayMonth(d.expiresOn, lang)}
                  {" "}{d.expiresOn.slice(0, 4)}</li>))}
          </ul>
        )}
      </div>
      {!me && <AskField />}
    </>
  );
}

function needsWord(id: string, state: Parameters<typeof attentionIds>[1],
  data: Parameters<typeof attentionIds>[0],
  t: (k: "people.segAttentionShort") => string):
  { state?: { word: string; tone: "warning" } } {
  return attentionIds(data, state).has(id)
    ? { state: { word: t("people.segAttentionShort"), tone: "warning" } }
    : {};
}
