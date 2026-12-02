import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { maskNode, useMaskText } from "../../ui/mask";
import { Empty, PageFoot, PageHead, Sheet } from "../../ui/templates";
import {
  lastRecord,
  saveView,
  savedView,
} from "../../ui/templates/listMotion";
import {
  packVersions,
  ruleRows,
  STATUS_ORDER,
  STATUS_WORD,
  statusCounts,
  type RuleRow,
} from "./data";
import s from "./rules.module.css";
import { MEANS_KEY, StatusWord, WORD_KEY } from "./StatusWord";

/** Fewer rows than this: no search box (a glance finds the row). */
const SEARCH_MIN = 8;

interface Segment {
  id: string;
  label: string;
  match(row: RuleRow): boolean;
}

/** The words a search matches for one rule. */
const searchText = (r: RuleRow): string => `${r.text} ${r.value} ` +
  `${r.packName} ${STATUS_WORD[r.status]} ${r.sourceNote ?? ""} ${r.key}`;

/** J and K move focus down and up the rows (not while typing). */
function useRowKeys(host: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = host.current;
    if (el === null) return undefined;
    const on = (e: KeyboardEvent): void => {
      const k = e.key.toLowerCase();
      if ((k !== "j" && k !== "k") || e.metaKey || e.ctrlKey ||
        e.altKey) return;
      const a = document.activeElement;
      if (a instanceof HTMLElement && (a.isContentEditable ||
        /^(input|textarea|select)$/i.test(a.tagName))) return;
      const rows = [...el.querySelectorAll<HTMLElement>("a[data-row]")];
      if (rows.length === 0) return;
      const at = a === null ? -1 : rows.findIndex((r) => r === a ||
        r.contains(a));
      const next = k === "j" ? Math.min(rows.length - 1, at + 1)
        : Math.max(0, at < 0 ? 0 : at - 1);
      rows[next]?.focus();
      rows[next]?.scrollIntoView({ block: "nearest" });
      e.preventDefault();
    };
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, [host]);
}

/** S19: every rule, where it comes from, and what changed. */
export function RuleList() {
  const { lang, t } = useLocale();
  const { state } = useDemo();
  const mask = useMaskText();
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const rows = [...ruleRows()];
  const counts = statusCounts();
  const packs = packVersions();
  const segments: Segment[] = [{ id: "all", label: t("swSetup.shAll"),
    match: () => true },
    ...STATUS_ORDER.filter((x) => counts[x] > 0).map((x): Segment => ({
      id: x, label: t(WORD_KEY[x]), match: (r) => r.status === x }))];
  const first = segments[0]?.id ?? "";

  // Search and filter outlive a trip to a record and back.
  const [key] = useState(() => location.hash);
  const [q, setQRaw] = useState(() => savedView()?.q ?? "");
  const [seg, setSegRaw] = useState(() => savedView()?.seg ?? first);
  const setQ = (v: string): void => {
    setQRaw(v);
    saveView(key, { q: v, seg });
  };
  const setSeg = (v: string): void => {
    setSegRaw(v);
    saveView(key, { q, seg: v });
  };
  const clear = (): void => {
    setQRaw("");
    setSegRaw(first);
    saveView(key, { q: "", seg: first });
  };
  // An empty or tiny list gets no search; a chip with nothing in it is
  // left out (never the first or the chosen one); one chip is no
  // choice, so then there is no chip row at all.
  const searching = rows.length >= SEARCH_MIN;
  const chips = segments.filter((x, i) => i === 0 || x.id === seg ||
    rows.some(x.match));
  const chipRow = rows.length > 0 && chips.length > 1;
  const active = chipRow ? segments.find((x) => x.id === seg) : undefined;
  const words = !searching ? []
    : q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = rows.filter((r) => (active === undefined ||
    active.match(r)) && words.every((w) =>
    searchText(r).toLowerCase().includes(w)));
  const host = useRef<HTMLDivElement>(null);
  useRowKeys(host);

  return (
    <div className={s.page}>
      <PageHead id={titleId} title={t("swSetup.shRules")}
        lede={t("swSetup.rlLede", { rules: rows.length,
          packs: packs.length })}
        state={{ word: rows.length === 0 ? t("tpl.stateEmpty")
          : t("tpl.stateRows", { n: rows.length }) }}
        actions={<><a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("setup", "rule-change")}>
          {t("swSetup.rlWaiting")}</a>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setOpen(true)}>{t("swSetup.rlChangeLog")}</button>
        </>} />
      <Card as="section" pad="none" labelledBy={titleId}>
        <div className={s.toolbar}>
          <span className={s.count}>{rows.length}</span>
          {searching && (
            <label className={s.search}>
              <span className="visually-hidden">{t("tpl.search")}</span>
              <input type="search" value={q} autoComplete="off"
                placeholder={t("tpl.search")}
                onChange={(e) => setQ(e.target.value)} />
            </label>
          )}
          {chipRow && (
            <div className={s.segments} role="group"
              aria-label={t("tpl.filter")}>
              {chips.map((x) => (
                <button key={x.id} type="button"
                  aria-pressed={seg === x.id}
                  onClick={() => setSeg(x.id)}>
                  {x.label}
                  <span className={s.segCount}>
                    {rows.filter(x.match).length === 0 ? ""
                      : rows.filter(x.match).length}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {shown.length === 0 ? (
          rows.length > 0 && (words.length > 0 ||
            (active !== undefined && active !== segments[0])) ? (
            <Empty filtered onClear={clear}
              title={t("tpl.noMatchTitle")}
              why={t("tpl.noMatch", { n: rows.length })} />
          ) : (
            <Empty title={rows.length === 0 ? t("tpl.emptyTitle")
              : t("tpl.nothingHere")} why={t("swSetup.rlEmpty")}
            kicker={rows.length === 0 ? t("tpl.firstUse")
              : t("tpl.noResults")} />
          )
        ) : (
          <div ref={host} className={s.listWrap}>
            <ul className={s.list} aria-label={t("swSetup.shRules")}>
              <li className={s.colHead} aria-hidden="true">
                <span>{t("swSetup.rlColRule")}</span>
                <span>{t("swSetup.rlColValue")}</span>
                <span>{t("swSetup.rlColSet")}</span>
                <span>{t("swSetup.shSource")}</span>
              </li>
              {shown.map((r) => {
                const href = hrefOf("setup", "rules", "packs", r.id);
                const current = href === lastRecord();
                return (
                  <li key={r.id} className={s.item} data-key={r.id}
                    data-current={current ? "true" : undefined}>
                    <span className={s.cellMain}>
                      <a className={s.open} href={href} data-row=""
                        aria-current={current ? "true" : undefined}>
                        {maskNode(mask, r.text)}</a>
                    </span>
                    <span className={s.cell}>
                      <span className={s.cellLabel}>
                        {t("swSetup.rlColValue")}</span>
                      {maskNode(mask, r.value)}
                    </span>
                    <span className={s.cell}>
                      <span className={s.cellLabel}>
                        {t("swSetup.rlColSet")}</span>
                      {maskNode(mask, r.packName)}
                    </span>
                    <span className={s.cell}>
                      <span className={s.cellLabel}>
                        {t("swSetup.shSource")}</span>
                      <StatusWord status={r.status} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <div className={s.foot}>
          <span className={s.shown} aria-live="polite">
            {t("tpl.shown", { n: shown.length, total: rows.length })}
          </span>
        </div>
      </Card>
      <Sheet open={open} title={t("swSetup.rlChangeLog")} onClose={() =>
        setOpen(false)}>
        <div className={s.sheetBody}>
          <h3>{t("swSetup.rlSetsInUse")}</h3>
          <ul className={s.history}>
            {packs.map((v) => (
              <li key={v.packId}>
                <span>{v.name}<small>{t("swSetup.rlVersion",
                  { version: v.version, rules: v.rules })}</small></span>
                <span className={s.when}>
                  {formatDate(v.effectiveFrom, lang)}</span>
              </li>
            ))}
          </ul>
          <h3>{t("swSetup.rlCompany")}</h3>
          {state.ruleEdits.length === 0 ? (
            <p>{t("swSetup.rlNoChanges")}</p>
          ) : (
            <ul className={s.history}>
              {state.ruleEdits.map((e) => (
                <li key={e.id}>
                  <span>{e.undone ? t("swSetup.setUndone", { what: e.what })
                    : e.what}
                    <small>{e.who}, {e.role}</small></span>
                  <span className={s.when}>{formatDate(e.on, lang)}</span>
                </li>
              ))}
            </ul>
          )}
          <h3>{t("swSetup.rlSourcesMean")}</h3>
          <ul className={s.history}>
            {STATUS_ORDER.map((x) => (
              <li key={x}><span>{t(WORD_KEY[x])}
                <small>{t(MEANS_KEY[x])}</small></span></li>
            ))}
          </ul>
        </div>
      </Sheet>
      <PageFoot />
    </div>
  );
}
