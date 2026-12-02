import { useEffect, useMemo, useRef, useState } from "react";
import { mayStartExit } from "./moves/exitAccess";
import type { Person } from "../demo/data/people-types";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { visibleIds } from "../demo/time-off";
import { formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { DensitySwitch } from "../prefs/DensitySwitch";
import { Drawer, useDrawerParam } from "../ui/Drawer";
import { Card } from "../ui/kit";
import { PageHead } from "../ui/templates";
import b from "../ui/button.module.css";
import { attentionIds } from "./attention";
import { filterPeople } from "./filter";
import { HistoryList } from "./PeopleHistory";
import { PeopleRecord, type RecordTab } from "./PeopleRecord";
import { PeopleRows } from "./PeopleRows";
import { statusWord } from "./words";
import s from "./PeopleWorkspace.module.css";

type View = "all" | "needs" | "joining" | "leavers";
const VIEWS: View[] = ["all", "needs", "joining", "leavers"];

/**
 * People as a workspace (design D): the list on one side, the chosen
 * person's record on the other, so stepping through people never
 * leaves the page. Saved views are tabs with quiet counts; J and K
 * step the list, Enter opens the full record, H opens the history
 * drawer (docked beside the record, kept in the address as
 * `?drawer=history`, so Back or a reload keeps it). Row density
 * (comfortable or compact) is the person's own, at the list's foot.
 * The full table and the department lists stay one link away.
 */
export function PeopleWorkspace() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [tab, setTab] = useState<RecordTab>("overview");
  const [hist, setHist] = useDrawerParam("history");
  const list = useRef<HTMLUListElement>(null);
  const asOf = data.people.asOf;
  const mine = useMemo(() => {
    const ids = new Set(visibleIds(data, state));
    return data.people.people().filter((x) => ids.has(x.id));
  }, [data, state]);
  const needs = attentionIds(data, state);
  const match: Record<View, (x: Person) => boolean> = {
    all: () => true,
    needs: (x) => needs.has(x.id),
    joining: (x) => x.joinedOn > asOf,
    leavers: (x) => x.status === "left",
  };
  const n = (v: View): number => mine.filter(match[v]).length;
  const rows = filterPeople(mine, query, null).filter(match[view]);
  const at = Math.max(rows.findIndex((x) => x.id === picked), 0);
  const cur = rows[at] ?? null;
  const step = (d: 1 | -1): void => {
    const next = rows[Math.min(Math.max(at + d, 0), rows.length - 1)];
    if (next === undefined) return;
    setPicked(next.id);
    // Keep the keyboard with the choice when it was in the list.
    if (list.current?.contains(document.activeElement) === true) {
      list.current.querySelector<HTMLElement>(
        `[data-person="${next.id}"]`)?.focus();
    }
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
      else if (e.key === "h" && cur !== null) setHist(!hist);
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  });
  // The chosen row stays in view as J and K move.
  useEffect(() => {
    const row = list.current?.querySelector("[aria-selected='true']");
    if (typeof row?.scrollIntoView === "function") {
      row.scrollIntoView({ block: "nearest" });
    }
  }, [cur?.id]);
  const label: Record<View, string> = { all: t("people.wsAll"),
    needs: t("people.wsNeeds"), joining: t("people.wsJoining"),
    leavers: t("people.wsLeavers") };
  const word = (x: Person): string => needs.has(x.id)
    ? t("people.segAttentionShort")
    : x.status === "active" ? t("people.wsActive") : statusWord(x, t);
  const title = state.role === "manager" ? t("people.titleTeam")
    : t("people.title");
  return (
    <>
    <div className={s.head}>
      <PageHead id="ws-title" title={title}
        actions={<>
          {state.role === "hr" && (
            <a className={`${b.btn} ${b.primary}`}
              href={hrefOf("people", "more")}>
              {t("people.addEmployee")}
            </a>)}
          {mayStartExit(state.role, state.readOnly === true) && (
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("people", "moves", "end")}>
              {t("people.recordLeaver")}</a>)}
        </>} />
    </div>
    <div className={s.page} data-drawer={hist && cur !== null ? "open"
      : undefined}>
      <Card as="section" labelledBy="ws-title" pad="none" container
        className={s.listPane}>
        <header className={s.listHead}>
          {/* The count sits outside the heading: the tab and the
            * window title read the heading alone ("People"). */}
          <span className={s.count} aria-label={t("people.wsCount",
            { count: formatNumber(mine.length, lang) })}>
            {formatNumber(mine.length, lang)}</span>
        </header>
        <div role="tablist" aria-label={t("people.wsViews")}
          className={s.views}>
          {VIEWS.filter((v) => v === "all" || v === view || n(v) > 0)
            .map((v) => (
            <button key={v} type="button" role="tab"
              aria-selected={view === v} className={s.view}
              onClick={() => setView(v)}>
              {label[v]}
              <span className={s.viewCount}>{formatNumber(n(v), lang)}</span>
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
          <PeopleRows rows={rows} chosen={cur?.id ?? null} label={title}
            word={word} onChoose={setPicked} listRef={list} />
        )}
        <footer className={s.listFoot}>
          <a className={s.tableLink} href={hrefOf("people", "table")}>
            {t("people.wsTable")}
          </a>
          <DensitySwitch className={s.density ?? ""} />
        </footer>
      </Card>
      <section className={s.record} aria-live="polite">
        {cur !== null && (
          <PeopleRecord id={cur.id} tab={tab} onTab={setTab}
            onHistory={() => setHist(true)} />
        )}
      </section>
      <Drawer docked open={hist && cur !== null}
        onClose={() => setHist(false)} title={t("people.wsHistory")}
        {...(cur === null ? {} : { lede: cur.name[lang] })}>
        {cur !== null && <HistoryList personId={cur.id} />}
      </Drawer>
    </div>
    </>
  );
}
