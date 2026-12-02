import { ContextPill } from "../ux/shell/ContextPill";
import { seatOf } from "../nav/seats";
import { PRODUCT_NAME } from "../brand";
import { useId } from "react";
import { hrefOf, type Route } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { barFor, wordOfRoute } from "../nav/registry";
import { phoneSlots, railFor, railOf } from "../nav/rail";
import { openIndex } from "../nav/indexStore";
import { NotificationsButton } from "../home/inbox/Notifications";
import { MessagesButton } from "../messages/MessagesButton";
import { Icon } from "../ui/Icon";
import { EntitySwitcher } from "../entities/EntitySwitcher";
import { DisplayMenu } from "./DisplayMenu";
import { RoleMenu } from "./RoleMenu";
import { Wordmark } from "./Wordmark";
import s from "./TopBar.module.css";
import { demoControlsShown } from "../demo/controls";

export function Ribbon() {
  const { lang, t } = useLocale();
  // A notice, not a control: nothing to tap (the 44 px target rule), the
  // fuller sentence is its tooltip and is read out with it.
  return (
    <div className={s.ribbon} data-demo-banner=""
      title={t("shell.ribbonHint")}>
      <span>{t("shell.ribbon", { product: PRODUCT_NAME[lang] })}</span>
      <span className="visually-hidden">{t("shell.ribbonHint")}</span>
    </div>
  );
}

/**
 * The reduced top bar (concept D): the wordmark, the command field
 * (Cmd K), then notifications, messages, the language switch (Arabic
 * stays a visible option), the display menu (theme and row density),
 * Hide amounts and the person menu. The six words moved to the left
 * rail (shell/Rail.tsx); on a phone the bottom bar (PhoneTabs) has them.
 */
export function TopBar(p: { route: Route; onSearch(): void }) {
  const { lang, t } = useLocale();
  return (
    <header className={s.bar} data-vt="bar">
      {demoControlsShown() && <Ribbon />}
      <div className={s.inner}>
        <a className={s.brand} href={hrefOf("home")}>
          <Wordmark label={PRODUCT_NAME[lang]} />
        </a>
        <button type="button" className={s.search} onClick={p.onSearch}
          title={t("shell.searchHint")} data-command=""
          aria-keyshortcuts="Control+K Meta+K /">
          <Icon name="search" />
          <span className={s.searchText}>{t("nav.cmdField")}</span>
          <span className="visually-hidden">{t("shell.searchHint")}</span>
          <kbd className={s.kbd} aria-hidden="true">⌘K</kbd>
        </button>
        <div className={s.tools}>
          {/* The bell stays in the bar on a phone too. */}
          <NotificationsButton className={s.iconBtn ?? ""} />
          <MessagesButton className={s.iconBtn ?? ""} />
          <ContextPill route={p.route} />
          <LangToggle />
          <span className={s.deskTools}>
            <DisplayMenu className={s.iconBtn ?? ""} />
            <AmountsToggle />
          </span>
          <RoleMenu />
        </div>
      </div>
      <EntitySwitcher />
    </header>
  );
}

/**
 * The phone's bottom bar: five slots (concept D, LEDGER 24ct): Home,
 * then the next three rail words, then "More", which opens the index
 * sheet (its section switcher keeps every other word reachable). The
 * count of slots never changes during a session; the bar clears the
 * home indicator (safe-area inset).
 */
export function PhoneTabs(p: { route: Route }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const seat = seatOf(state);
  const entries = railFor(seat);
  const slots = phoneSlots(entries);
  const word = wordOfRoute(seat, p.route, { data, state });
  const at = railOf(entries, word, p.route);
  const here = slots.some((e) => e.id === at) ? at : "more";
  return (
    <nav className={s.tabs} aria-label={t("shell.sections")}
      data-vt="phone">
      {slots.map((e) => (
        <a key={e.id} className={s.tab} href={e.id === "home" ?
          hrefOf("home") : e.id === "inbox" ? hrefOf("home", "tasks")
            : hrefOf("s", e.id)}
          aria-current={here === e.id ? "page" : undefined}>
          <Icon name={e.icon} size={22} />
          <span>{t(e.label)}</span>
        </a>
      ))}
      <button type="button" className={s.tab} aria-haspopup="dialog"
        aria-current={here === "more" ? "page" : undefined}
        onClick={() => openIndex(word !== null && word !== "home" ? word
          : (entries.find((e) => !slots.includes(e) && e.id !== "home" &&
            e.id !== "inbox")?.section ??
            barFor(seat).find((w) => w !== "home") ?? "people"))}>
        <Icon name="more" size={22} />
        <span>{t("shell.navMore")}</span>
      </button>
    </nav>
  );
}

/** Hide amounts: one switch for the whole demo; the chairman's board
 * carries it too (shell/CompanyStatus.tsx). */
export function AmountsToggle() {
  const { t } = useLocale();
  const { state, dispatch } = useDemo();
  const label = state.hideAmounts ? t("shell.showAmounts")
    : t("shell.hideAmounts");
  return (
    <button type="button" className={`${s.iconBtn ?? ""} ${s.amounts ?? ""}`}
      aria-label={label} title={label} aria-pressed={state.hideAmounts}
      onClick={() => dispatch({ type: "toggle-amounts" })}>
      <span className={s.swap} data-on={state.hideAmounts}>
        <Icon name="eye" size={18} />
        <Icon name="eyeOff" size={18} />
      </span>
      <span className={s.amountsText} aria-hidden="true">{label}</span>
    </button>
  );
}

/**
 * The language switch, beside the display menu: it shows the name of
 * the language it switches to, in that language's own script. The
 * review status of the Arabic text is said here and nowhere else.
 */
function LangToggle() {
  const { lang, t, setLang } = useLocale();
  const next = lang === "en" ? "ar" : "en";
  const shown = next === "ar" ? t("common.arabic") : t("common.english");
  const help = useId();
  return (
    <button type="button" className={s.langBtn} lang={next}
      aria-label={`${shown} - ${next === "ar" ? t("shell.toArabic")
        : t("shell.toEnglish")}`}
      aria-describedby={help} title={t("common.arReviewBanner")}
      onClick={() => setLang(next)}>
      <span>{shown}</span>
      <span id={help} className="visually-hidden" lang={lang}>
        {t("common.arReviewBanner")}
      </span>
    </button>
  );
}
