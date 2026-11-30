import { useEffect, useRef } from "react";
import type { Route } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import { Icon } from "../../ui/Icon";
import { useModal } from "../../ui/presence";
import { TabsBar, type TabItem } from "../../ui/TabsBar";
import { useDirty } from "./dirty";
import { HOME_ID } from "./tabStore";
import { useTabs } from "./useTabs";
import s from "./TabStrip.module.css";

/** Asks the strip to open a page in a new tab (palette, index, links). */
export const NEW_TAB = "mubinflow:new-tab";

export function openInNewTab(href: string): void {
  dispatchEvent(new CustomEvent(NEW_TAB, { detail: href }));
}

/**
 * The shell's open pages as tabs (concept D): a Home tab that stays, a
 * tab for each record opened beside it, the current one following the
 * route. Hidden on a phone (one page at a time there). Leaving or
 * closing a tab whose form has unsaved entries asks first.
 */
export function TabStrip(p: { route: Route; on: boolean; tunnel: boolean;
  onNew(): void }) {
  const { t } = useLocale();
  const tabs = useTabs(p.route, p.on);
  const dirty = useDirty();
  useEffect(() => {
    const on = (e: Event): void => {
      const href = (e as CustomEvent<string>).detail;
      if (typeof href === "string") tabs.openTab(href);
    };
    addEventListener(NEW_TAB, on);
    return () => removeEventListener(NEW_TAB, on);
  }, [tabs]);
  const items: TabItem[] = tabs.state.tabs.map((x) => ({
    id: x.id, label: x.title, closable: x.id !== HOME_ID,
    dirty: dirty && x.id === tabs.state.active,
    icon: x.id === HOME_ID && x.href === "#/home"
      ? <Icon name="home" size={16} /> : undefined,
  }));
  return (
    <div className={s.strip}>
      {p.tunnel ? (
        <nav className={s.tunnel} aria-label={t("nav.tunnelLabel")}>
          <a href="#/home">
            <Icon name="arrowEnd" size={16} />{t("nav.tunnelBack")}
          </a>
        </nav>
      ) : <TabsBar label={t("nav.tabsLabel")} items={items}
        activeId={tabs.state.active} onSelect={tabs.selectTab}
        onClose={tabs.closeTab} onNew={p.onNew}
        newLabel={t("nav.tabNew")}
        closeLabel={(title) => t("nav.tabClose", { title })} />}
      {tabs.pending !== null && (
        <Leave title={tabs.pending.title} onKeep={tabs.cancelLeave}
          onLeave={tabs.confirmLeave} />
      )}
    </div>
  );
}

/** The question when a tab with unsaved entries is closed or left. */
function Leave(p: { title: string; onKeep(): void; onLeave(): void }) {
  const { t } = useLocale();
  const ref = useRef<HTMLDialogElement>(null);
  useModal(ref, true);
  return (
    <dialog ref={ref} className={s.leave} onClose={p.onKeep}
      aria-labelledby="leave-title" aria-describedby="leave-body">
      <h2 id="leave-title" className={s.leaveTitle}>
        {t("nav.tabDirtyTitle")}
      </h2>
      <p id="leave-body" className={s.leaveBody}>
        {t("nav.tabDirtyBody", { title: p.title })}
      </p>
      <div className={s.leaveActions}>
        <button type="button" className={s.keep} autoFocus
          onClick={p.onKeep}>{t("nav.tabKeep")}</button>
        <button type="button" className={s.go} onClick={p.onLeave}>
          {t("nav.tabLeave")}
        </button>
      </div>
    </dialog>
  );
}
