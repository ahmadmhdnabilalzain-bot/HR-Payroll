import {
  Fragment, useEffect, useRef, useState, type KeyboardEvent,
} from "react";
import { hrefOf, type Route } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { openIndex } from "../nav/indexStore";
import { useNavPrefs } from "../nav/navPrefs";
import { railCount, railFor, railOf, railRoute, type RailEntry,
  type RailId } from "../nav/rail";
import { areasFor, wordOfRoute } from "../nav/registry";
import { seatOf } from "../nav/seats";
import type { SectionId } from "../nav/types";
import { Icon } from "../ui/Icon";
import { Glyph } from "./glyphs";
import type { MessageKey } from "../i18n/t";
import s from "./Rail.module.css";

/** The rail's three groups (presentational only: the order is the
 * registry's). Pay and reports are money; setup is the company. */
const GROUP_OF: Readonly<Record<string, Group>> = {
  pay: "money",
  reports: "money",
  setup: "company",
};

type Group = "work" | "money" | "company";

const GROUP_LABEL: Readonly<Record<Group, MessageKey>> = {
  work: "shell.groupWork",
  money: "shell.groupMoney",
  company: "shell.groupCompany",
};

function groupOf(e: { id: string } | undefined): Group {
  return e === undefined ? "work" : GROUP_OF[e.id] ?? "work";
}

/**
 * The short left rail (concept D, LEDGER 24cq): at most seven entries,
 * live counts, icons only when folded (the fold is remembered per
 * person), and an "All pages" index behind every entry. One tab stop:
 * arrows move between entries (Home and End jump), the arrow toward the
 * content reaches an entry's index button and back. Hidden under 760 px,
 * where the bottom bar takes over (PhoneTabs).
 */
/**
 * The query under which Rail.module.css hides the rail. The company line
 * sits in the rail only, so it is left out of the page where the rail is
 * hidden: a hidden copy would still be the first match for the company's
 * name in the page's text.
 */
const RAIL_HIDDEN = "(max-width: 760px), (pointer: coarse) and "
  + "(max-height: 500px)";

/** True while the rail is hidden (a phone, or a short touch screen). */
function useRailHidden(): boolean {
  const [hidden, setHidden] = useState(() => typeof matchMedia !== "function"
    ? false : matchMedia(RAIL_HIDDEN).matches);
  useEffect(() => {
    if (typeof matchMedia !== "function") return undefined;
    const mq = matchMedia(RAIL_HIDDEN);
    const on = (): void => setHidden(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return hidden;
}

export function Rail(p: { route: Route }) {
  const railHidden = useRailHidden();
  const { t, lang } = useLocale();
  const { data, state } = useDemo();
  const nav = useNavPrefs();
  const seat = seatOf(state);
  const c = { data, state };
  const entries = railFor(seat);
  const word = wordOfRoute(seat, p.route, c);
  const here = railOf(entries, word, p.route);
  const list = useRef<HTMLUListElement>(null);
  const [stop, setStop] = useState<RailId | null>(null);
  const tabStop = stop ?? here ?? entries[0]?.id ?? null;
  const dir = typeof document === "undefined" ? "ltr"
    : document.documentElement.dir;
  const toward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
  const away = dir === "rtl" ? "ArrowRight" : "ArrowLeft";

  useEffect(() => {
    const on = (e: globalThis.KeyboardEvent): void => {
      if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
        e.preventDefault();
        nav.setFolded(!nav.folded);
      }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, [nav]);

  const focusLink = (id: RailId): void => {
    setStop(id);
    list.current?.querySelector<HTMLElement>(`[data-rail="${id}"]`)?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLUListElement>): void => {
    const el = e.target as HTMLElement;
    const id = el.closest<HTMLElement>("[data-row]")?.dataset["row"] as
      RailId | undefined;
    if (id === undefined) return;
    const at = entries.findIndex((x) => x.id === id);
    const go = (i: number): void => {
      e.preventDefault();
      const next = entries[(i + entries.length) % entries.length];
      if (next !== undefined) focusLink(next.id);
    };
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(entries.length - 1);
    else if (e.key === toward && el.dataset["rail"] !== undefined &&
      nav.folded === false) {
      const b = el.closest("[data-row]")
        ?.querySelector<HTMLElement>("[data-index]");
      if (b !== null && b !== undefined) {
        e.preventDefault();
        b.focus();
      }
    } else if (e.key === away && el.dataset["index"] !== undefined) {
      e.preventDefault();
      focusLink(id);
    }
  };
  const first = (w: SectionId | null): SectionId => w !== null &&
    w !== "home" ? w : (entries.find((x) => x.id !== "home" &&
      x.id !== "inbox" && areasFor(seat, x.section).length > 0)?.section ??
      "people");
  return (
    <aside className={s.rail} data-folded={nav.folded} data-vt="rail">
      <nav aria-label={t("shell.sections")} className={s.nav}>
        <ul ref={list} className={s.list} onKeyDown={onKey}>
          {entries.map((e, i) => (
            <Fragment key={e.id}>
              {nav.folded === false && (i === 0 ||
                groupOf(entries[i - 1]) !== groupOf(e)) && (
                <li className={s.group} data-group={groupOf(e)}>
                  {t(GROUP_LABEL[groupOf(e)])}
                </li>
              )}
              <Row e={e} current={here === e.id}
                tabbable={tabStop === e.id} folded={nav.folded}
                count={railCount(e, seat, c)}
                href={href(e, seat, c)} onStop={() => setStop(e.id)} />
            </Fragment>
          ))}
        </ul>
      </nav>
      <div className={s.foot}>
        {nav.folded === false && !railHidden && (
          <div className={s.company} data-company="">
            <span className={s.mono} aria-hidden="true">
              {data.companyName[lang].charAt(0)}
            </span>
            <span className={s.text}>{data.companyName[lang]}</span>
          </div>
        )}
        <button type="button" className={s.footBtn}
          title={t("nav.allPages")} aria-haspopup="dialog"
          onClick={() => openIndex(first(word))}>
          <Glyph name="grid" />
          <span className={s.text}>{t("nav.allPages")}</span>
        </button>
        <button type="button" className={s.footBtn} aria-expanded={!nav.folded}
          title={nav.folded ? t("nav.unfoldRail") : t("nav.foldRail")}
          onClick={() => nav.setFolded(!nav.folded)}>
          <span className={s.fold} data-folded={nav.folded}>
            <Glyph name="fold" />
          </span>
          <span className={s.text}>
            {nav.folded ? t("nav.unfoldRail") : t("nav.foldRail")}
          </span>
        </button>
      </div>
    </aside>
  );
}

function href(e: RailEntry, seat: ReturnType<typeof seatOf>,
  c: Parameters<typeof railRoute>[2]): string {
  const r = railRoute(e, seat, c);
  return hrefOf(r.section, ...(r.rest ?? []));
}

function Row(p: { e: RailEntry; current: boolean; tabbable: boolean;
  folded: boolean; count: number | null; href: string;
  onStop(): void }) {
  const { t } = useLocale();
  const label = t(p.e.label);
  return (
    <li className={s.row} data-row={p.e.id}>
      <a className={s.link} href={p.href} data-rail={p.e.id}
        tabIndex={p.tabbable ? 0 : -1} title={p.folded ? label : undefined}
        aria-current={p.current ? "page" : undefined}
        onFocus={p.onStop}>
        <Icon name={p.e.icon} size={20} />
        <span className={s.text}>{label}</span>
        {p.count !== null && (
          <span className={s.count} aria-label={t("shell.countWaiting",
            { count: p.count })}>
            <span aria-hidden="true">{p.count}</span>
          </span>
        )}
      </a>
      {p.e.id !== "home" && p.e.id !== "inbox" && (
        <button type="button" className={s.index} data-index=""
          tabIndex={-1} aria-haspopup="dialog"
          aria-label={t("nav.indexOf", { section: label })}
          title={t("nav.indexOf", { section: label })}
          onClick={() => openIndex(p.e.section)}>
          <Glyph name="list" size={16} />
        </button>
      )}
    </li>
  );
}
