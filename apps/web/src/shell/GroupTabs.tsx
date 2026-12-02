import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { Route } from "../demo/route";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { routeOf } from "../nav/registry";
import { shortOf } from "../nav/short";
import { useGlide } from "../ui/glide";
import { Icon } from "../ui/Icon";
import { tabsAt } from "./groupTabs";
import { fitTabs } from "./tabFit";
import s from "./GroupTabs.module.css";
import { seatOf } from "../nav/seats";

/** Pages with their own step control: the pay run's four steps. */
const OWN_STEPS = /^pay-run\/(review|fix|approve|pay)$/;

/** Below this width the phone's bottom bar takes over (as the rail
 * does): the row then scrolls sideways inside its own box. */
const WIDE = "(min-width: 760px)";

/**
 * The group tabs shown at `route`, or null: the one rule GroupTabs
 * draws by and PageHead reads, so a page under tabs drops its
 * breadcrumb row and sets its title 56 px under the tabs.
 */
export function useGroupTabs(route: Route)
  : ReturnType<typeof tabsAt> {
  const { data, state } = useDemo();
  if (OWN_STEPS.test([route.section, ...route.rest].join("/"))) {
    return null;
  }
  return tabsAt(seatOf(state), { data, state }, route.section, route.rest);
}

/**
 * The sibling areas of the page you are on, as tabs: the panel opens a
 * group's first area and the rest of the group sits here, drawn from
 * the registry for the role. Shown only on an area's own page (not on
 * a record under it) and only when the group has more than one area.
 */
export function GroupTabs(p: { route: Route }) {
  const { t } = useLocale();
  const found = useGroupTabs(p.route);
  if (found === null) return null;
  return <Tabs found={found} label={t("shell.groupTabs")}
    section={p.route.section} />;
}

/** Whether the viewport is at least the wide breakpoint. */
function useWide(): boolean {
  const [wide, setWide] = useState(() => typeof matchMedia !== "function" ||
    matchMedia(WIDE).matches);
  useEffect(() => {
    if (typeof matchMedia !== "function") return undefined;
    const mq = matchMedia(WIDE);
    const on = (): void => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

const sameWidths = (a: number[] | null, b: number[]): boolean =>
  a !== null && a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * The row. On a wide screen every tab that fits sits on one line and the
 * rest fold into "More" (tabFit.ts decides which; the current tab always
 * shows). Each tab is measured once in a hidden copy of the row, so the
 * split is exact, and it is redone when the width, the labels or the
 * language change. On a phone the whole row scrolls sideways inside
 * itself, with the current tab brought into view. The chosen pill glides
 * (ui/glide.ts).
 */
function Tabs(p: { found: NonNullable<ReturnType<typeof tabsAt>>;
  label: string; section: string }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const c = { data, state };
  const wide = useWide();
  const row = useRef<HTMLUListElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLUListElement>(null);
  useGlide(row, "pill");
  const { at, tabs: sibs } = p.found;
  const labels = sibs.map((a) => shortOf(a, lang));
  const hrefs = sibs.map((a) => {
    const r = routeOf(a, c);
    return hrefOf(r.section, ...(r.rest ?? []));
  });
  const current = sibs.findIndex((a) => a.id === at.id);
  const [widths, setWidths] = useState<number[] | null>(null);
  const [moreW, setMoreW] = useState(0);
  const [gap, setGap] = useState(0);
  const [avail, setAvail] = useState(0);
  const key = `${lang}|${labels.join("\u0000")}`;

  // Measure the hidden copy: once per label set and language, and again
  // when the fonts land (their widths change the split).
  useLayoutEffect(() => {
    const m = measure.current;
    if (m === null) return undefined;
    let live = true;
    const read = (): void => {
      if (!live) return;
      const ws = Array.from(m.querySelectorAll<HTMLElement>("[data-tab]"))
        .map((el) => el.getBoundingClientRect().width);
      const more = m.querySelector<HTMLElement>("[data-more]")
        ?.getBoundingClientRect().width ?? 0;
      setWidths((prev) => sameWidths(prev, ws) ? prev : ws);
      setMoreW(more);
      setGap(parseFloat(getComputedStyle(m).columnGap) || 0);
    };
    read();
    void document.fonts?.ready.then(read);
    return () => {
      live = false;
    };
  }, [key]);

  // The row's own width, kept current as the window changes.
  useLayoutEffect(() => {
    const el = line.current;
    if (el === null) return undefined;
    const read = (): void => setAvail(el.clientWidth);
    read();
    if (typeof ResizeObserver !== "function") {
      addEventListener("resize", read);
      return () => removeEventListener("resize", read);
    }
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // A phone row scrolls: bring the current tab into view.
  useLayoutEffect(() => {
    if (wide) return;
    const now = row.current?.querySelector<HTMLElement>(
      "[aria-current='page']");
    now?.scrollIntoView?.({ block: "nearest", inline: "center" });
  }, [wide, at.id, key]);

  const fit = wide && widths !== null && widths.length === sibs.length &&
    avail > 0 ? fitTabs(widths, current, avail, gap, moreW) : null;
  const shownIx = new Set(fit === null ? sibs.map((_, i) => i) : fit.shown);
  const hidden = fit === null ? [] : fit.hidden;
  return (
    <nav className={s.wrap} aria-label={p.label} data-vt="tabs">
      <div className={s.line} ref={line}>
        <ul className={s.tabs} ref={row}>
          {sibs.map((a, i) => shownIx.has(i) && (
            <li key={a.id}>
              <a className={s.tab} href={hrefs[i]}
                aria-current={a.id === at.id ? "page" : undefined}>
                {labels[i]}
              </a>
            </li>
          ))}
        </ul>
        {hidden.length > 0 && (
          <MoreTabs label={t("shell.groupMore")}
            hiddenLabel={t("shell.groupMoreHidden", { count: hidden.length })}
            items={hidden.map((i) => ({
              id: sibs[i]?.id ?? String(i), label: labels[i] ?? "",
              href: hrefs[i] ?? "" }))} />
        )}
      </div>
      <div className={s.measure} aria-hidden="true">
        <ul className={s.tabs} ref={measure}>
          {sibs.map((a, i) => (
            <li key={a.id}>
              <span className={s.tab} data-tab="">{labels[i]}</span>
            </li>
          ))}
          <li>
            <span className={`${s.tab} ${s.moreTab}`} data-more="">
              {t("shell.groupMore")}
              <span className={s.chev}>
                <Icon name="chevronDown" size={16} />
              </span>
            </span>
          </li>
        </ul>
      </div>
    </nav>
  );
}

/**
 * "More": a disclosure with the folded tabs as links. Its accessible
 * name carries the count of tabs under it. Esc or a click away closes
 * it and focus returns to the button; it fades in on --dur-fast
 * (static under reduced motion, through the tokens).
 */
function MoreTabs(p: { label: string; hiddenLabel: string;
  items: { id: string; label: string; href: string }[] }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return undefined;
    const away = (e: PointerEvent): void => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent): void => {
      if (e.key !== "Escape") return;
      setOpen(false);
      btn.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className={s.more} ref={box}>
      <button ref={btn} type="button" className={`${s.tab} ${s.moreTab}`}
        aria-label={p.hiddenLabel}
        aria-expanded={open} aria-controls={id}
        onClick={() => setOpen((o) => !o)}>
        {p.label}
        <span className={s.chev} aria-hidden="true">
          <Icon name="chevronDown" size={16} />
        </span>
      </button>
      <ul id={id} className={s.moreList} hidden={!open}>
        {p.items.map((x) => (
          <li key={x.id}>
            <a className={s.moreLink} href={x.href}
              onClick={() => setOpen(false)}>{x.label}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
