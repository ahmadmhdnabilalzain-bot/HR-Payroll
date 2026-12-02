import { useEffect, useMemo, useRef, useState, type CSSProperties,
  type KeyboardEvent, type RefObject } from "react";
import { hrefOf, useRoute } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Glyph } from "../shell/glyphs";
import { useModal } from "../ui/presence";
import { closeIndex, openIndex, useIndexMore, useIndexOpen }
  from "./indexStore";
import { indexGroups, indexSections } from "./indexModel";
import { useNavPrefs } from "./navPrefs";
import { personalFor, type PersonalPanel } from "./personal";
import { areasFor, routeOf, WORD } from "./registry";
import { seatOf } from "./seats";
import { shortOf } from "./short";
import type { Lang } from "../i18n/types";
import type { Area, SectionId } from "./types";
import s from "./IndexSheet.module.css";

/**
 * "All pages" (concept D, section-index-open): a full-width sheet under
 * the top bar for one section: its groups with live counts, a filter
 * field, a section switcher (so every section stays one step away on a
 * phone, where the rail is hidden), and a right column of Pinned,
 * Recent and Saved views kept per person. Keys: arrows move between
 * pages, Enter opens, P pins or unpins, Esc closes. A native modal
 * dialog, so focus is trapped and returns to what opened it.
 *
 * WALK FIX 15: opened by the phone's More tab, the sheet starts on the
 * person's own pages (My pay, My time, ...) and an "All pages" entry
 * opens the full list with its filter.
 */
export function IndexSheet() {
  const open = useIndexOpen();
  const ref = useRef<HTMLDialogElement>(null);
  const shown = useModal(ref, open !== null);
  const more = useIndexMore();
  const route = useRoute();
  const { t } = useLocale();
  useEffect(() => closeIndex(), [route]);
  // The sheet drops from the bottom edge of the bar (the ribbon above
  // it scrolls away), so measure where that is each time it opens.
  useEffect(() => {
    if (open === null) return;
    const bar = document.querySelector('[data-vt="bar"]');
    const edge = Math.max(0, bar?.getBoundingClientRect().bottom ?? 57);
    ref.current?.style.setProperty("--ix-top", `${Math.round(edge)}px`);
  }, [open]);
  return (
    <dialog ref={ref} className={s.dialog} onClose={closeIndex}
      aria-label={t("nav.allPages")}>
      {shown && open !== null && <Sheet section={open} more={more} />}
    </dialog>
  );
}

function Sheet(p: { section: SectionId; more: boolean }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const nav = useNavPrefs();
  const seat = seatOf(state);
  const c = { data, state };
  const [query, setQuery] = useState("");
  // The phone's More sheet shows the person's own pages until "All
  // pages" is chosen; every other opening shows the full list.
  const [showAll, setShowAll] = useState(!p.more);
  const personalMode = p.more && !showAll;
  const personal = personalFor(seat);
  // On a touch screen the filter must not grab focus: the keyboard
  // would rise over the list the person came to read.
  const [typing] = useState(() => typeof matchMedia !== "function" ||
    matchMedia("(pointer: fine)").matches);
  const body = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  // The dialog picks its first field once it opens, after this mounts.
  useEffect(() => {
    if (typing) return undefined;
    const id = requestAnimationFrame(() => closeBtn.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [typing]);
  const groups = useMemo(() => indexGroups(seat, p.section, c, lang,
    t("shell.groupMore"), query), [seat, p.section, data, state, lang, t,
    query]);
  const sections = indexSections(seat);
  const all = areasFor(seat);
  const label = t(WORD[p.section]);
  const pages = groups.reduce((n, g) => n + g.rows.length, 0);
  const waiting = groups.flatMap((g) => g.rows).reduce((n, r) =>
    n + (r.count ?? 0), 0);
  const rows = (): HTMLAnchorElement[] => [...(body.current
    ?.querySelectorAll<HTMLAnchorElement>("a[data-area]") ?? [])];
  const move = (e: KeyboardEvent<HTMLElement>): void => {
    const el = e.target as HTMLElement;
    const list = rows();
    const at = list.indexOf(el as HTMLAnchorElement);
    const go = (i: number): void => {
      e.preventDefault();
      list[(i + list.length) % list.length]?.focus();
    };
    if (e.key === "ArrowDown" && at < 0 && list.length > 0) go(0);
    else if (at < 0) return;
    else if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp" && at === 0) {
      e.preventDefault();
      body.current?.querySelector<HTMLElement>("input")?.focus();
    } else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(list.length - 1);
    else if (e.key.toLowerCase() === "p" && !e.metaKey && !e.ctrlKey) {
      const id = el.dataset["area"];
      if (id !== undefined) {
        e.preventDefault();
        nav.pin(id);
      }
    }
  };
  const pinned = nav.pins.map((id) => all.find((a) => a.id === id))
    .filter((a): a is Area => a !== undefined);
  const here = location.hash;
  const savedHere = nav.saved.some((v) => v.href === here);
  return (
    <div className={s.sheet} ref={body} onKeyDown={move}>
      {personalMode ? (
        <PersonalMain panels={personal} lang={lang} closeRef={closeBtn}
          onAll={() => setShowAll(true)} />
      ) : (
      <div className={s.main}>
        <header className={s.head}>
          <div>
            <h2 className={s.title}>{label}</h2>
            <p className={s.summary}>
              {t("nav.indexSummary", { count: pages })}
              {waiting > 0 && `, ${t("nav.indexWaiting",
                { count: waiting })}`}
            </p>
            <p className={s.keys} aria-hidden="true">
              <kbd>↑</kbd><kbd>↓</kbd>{t("shell.keyMove")}{" "}
              <kbd>↵</kbd>{t("shell.keyOpen")}{" "}
              <kbd>P</kbd>{t("nav.indexKeys")}{" "}
              {/* i18n-ok: keycap legend */}
              <kbd>Esc</kbd>{t("shell.keyClose")}
            </p>
          </div>
          <label className={s.filter}>
            <Glyph name="filter" size={18} />
            <span className="visually-hidden">
              {t("nav.indexFilter", { section: label })}
            </span>
            <input type="search" autoFocus={typing} value={query}
              placeholder={t("nav.indexFilter", { section: label })}
              data-no-dirty=""
              onChange={(e) => setQuery(e.target.value)} />
          </label>
          <button type="button" className={s.close} ref={closeBtn}
            onClick={closeIndex}>
            {t("nav.indexClose")}
          </button>
        </header>
        <nav className={s.switch} aria-label={t("nav.indexSections")}>
          {sections.map((w) => (
            <button key={w} type="button" className={s.pill}
              aria-pressed={w === p.section}
              onClick={() => {
                setQuery("");
                openIndex(w);
              }}>{t(WORD[w])}</button>
          ))}
        </nav>
        {groups.length === 0 ? (
          <p className={s.none} role="status">
            {t("nav.indexNoMatch", { query })}
          </p>
        ) : (
          <div className={s.groups}>
            {groups.map((g, gi) => (
              <section key={g.id} className={s.group}
                aria-labelledby={`ix-${g.id}`}
                style={{ "--i": gi } as CSSProperties}>
                <h3 id={`ix-${g.id}`} className={s.groupName}>{g.label}</h3>
                <ul className={s.rows}>
                  {g.rows.map((r) => (
                    <li key={r.area.id} className={s.item}>
                      <a className={s.row} href={r.href}
                        data-area={r.area.id}
                        aria-keyshortcuts="P"
                        data-stop={r.area.stopsPay === true ? "true"
                          : undefined}>
                        <span className={s.name}>{r.label}</span>
                        {r.count !== null && (
                          <span className={s.num}>{r.count}</span>
                        )}
                        {nav.pins.includes(r.area.id) && (
                          <span className={s.pinned}
                            role="img" aria-label={t("nav.indexPinned")}>
                            <Glyph name="pin" size={14} />
                          </span>
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
      )}
      <aside className={s.side}>
        <List title={t("nav.indexPinned")}
          empty={t(typeof matchMedia === "function"
          && matchMedia("(hover: none)").matches
          ? "nav.indexNoPinsTouch" : "nav.indexNoPins")}
          items={pinned.map((a) => ({ key: a.id,
            label: shortOf(a, lang), hint: t(WORD[a.section]),
            href: hrefOf(routeOf(a, c).section,
              ...(routeOf(a, c).rest ?? [])) }))} />
        <List title={t("nav.indexRecent")} empty={t("nav.indexNoRecent")}
          items={nav.recent.map((r) => ({ key: r.href, label: r.label,
            hint: ago(r.at, lang), href: r.href }))} />
        <List title={t("nav.indexSaved")} empty={t("nav.indexNoSaved")}
          items={nav.saved.map((v) => ({ key: v.id, label: v.label,
            hint: "", href: v.href }))}
          action={savedHere
            ? { label: t("nav.indexUnsave"), run: () => nav.unsave(here) }
            : { label: t("nav.indexSave"), run: () => nav.save({ id: here,
              label: pageLabel(), href: here }) }} />
      </aside>
    </div>
  );
}

/**
 * The More sheet's first screen: the person's own pages in plain
 * groups, then "All pages", which opens the full list and its filter.
 */
function PersonalMain(p: { panels: PersonalPanel[]; lang: Lang;
  closeRef: RefObject<HTMLButtonElement | null>; onAll(): void }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const c = { data, state };
  return (
    <div className={s.main}>
      <header className={s.head}>
        <div>
          <h2 className={s.title}>{t("shell.navMore")}</h2>
          <p className={s.summary}>{t("nav.personalHead")}</p>
        </div>
        <button type="button" className={s.close} ref={p.closeRef}
          onClick={closeIndex}>
          {t("nav.indexClose")}
        </button>
      </header>
      <div className={s.groups}>
        {p.panels.map((g, gi) => (
          <section key={g.id} className={s.group}
            aria-labelledby={`ix-p-${g.id}`}
            style={{ "--i": gi } as CSSProperties}>
            <h3 id={`ix-p-${g.id}`} className={s.groupName}>
              {t(g.label)}
            </h3>
            <ul className={s.rows}>
              {g.areas.map((a) => {
                const r = routeOf(a, c);
                return (
                  <li key={a.id} className={s.item}>
                    <a className={s.row} data-area={a.id}
                      href={hrefOf(r.section, ...(r.rest ?? []))}>
                      <span className={s.name}>{shortOf(a, p.lang)}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <button type="button" className={s.quiet} onClick={p.onAll}>
        {t("nav.allPages")}
      </button>
    </div>
  );
}

interface Item {
  key: string;
  label: string;
  hint: string;
  href: string;
}

function List(p: { title: string; empty: string; items: Item[];
  action?: { label: string; run(): void } }) {
  const id = `ix-side-${p.title}`;
  return (
    <section className={s.list} aria-labelledby={id}>
      <h3 id={id} className={s.groupName}>{p.title}</h3>
      {p.items.length === 0 ? <p className={s.empty}>{p.empty}</p> : (
        <ul className={s.rows}>
          {p.items.map((i) => (
            <li key={i.key} className={s.item}>
              <a className={s.row} href={i.href}>
                <span className={s.name}>{i.label}</span>
                {i.hint !== "" && <span className={s.hint}>{i.hint}</span>}
              </a>
            </li>
          ))}
        </ul>
      )}
      {p.action !== undefined && (
        <button type="button" className={s.quiet} onClick={p.action.run}>
          {p.action.label}
        </button>
      )}
    </section>
  );
}

/** The heading of the page under the sheet, else the path. */
export function pageLabel(): string {
  const h1 = document.querySelector("main h1")?.textContent?.trim();
  return h1 !== undefined && h1 !== "" ? h1 : location.hash.replace("#/", "");
}

const AGO: Record<"en" | "ar", [string, string, string, string]> = {
  en: ["now", "min", "h", "Earlier"],
  ar: ["الآن", "د", "س", "سابقاً"] };

/** Real elapsed time (not a calendar date), for the Recent list. */
export const stamp = (): number => performance.timeOrigin + performance.now();

/** A short age: "now", "5 min", "3 h", else "Earlier". */
export function ago(at: number, lang: "en" | "ar", now = stamp()): string {
  const m = Math.max(0, Math.round((now - at) / 60000));
  const [n, min, h, earlier] = AGO[lang];
  if (m < 1) return n;
  if (m < 60) return `${m} ${min}`;
  if (m < 60 * 24) return `${Math.round(m / 60)} ${h}`;
  return earlier;
}
