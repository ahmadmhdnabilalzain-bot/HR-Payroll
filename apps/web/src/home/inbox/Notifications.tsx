import { useState } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { amountsHidden, maskMoney } from "../../ui/mask";
import b from "../../ui/button.module.css";
import { Icon } from "../../ui/Icon";
import { Sheet } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { Card } from "../../ui/kit";
import { itemHref } from "../../item/href";
import { textIn, titleIn } from "./lang";
import { RedFlag } from "../../hrflags/RedFlag";
import { hrefOf } from "../../demo/route";
import { bellNotes, inboxNotes } from "./model";
import { clearPlan } from "./clear";
import pg from "./inbox-pages.module.css";
import s from "./inbox.module.css";

/**
 * The bell at the right of the bar (navigation map, section 2): the
 * role's notifications in a side sheet, newest first. Opening one marks
 * it read. "Clear all" removes the informational ones from the bell (see
 * home/inbox/clear.ts): it asks once first when unread items still need
 * an action, and those stay until they are decided. Cleared items can be
 * shown again and restored.
 */
export function NotificationsButton(p: { className: string }) {
  const [open, setOpen] = useState(false);
  const { label, unread } = useUnread();
  return (
    <>
      <button type="button" className={`${p.className} ${s.bell}`}
        aria-label={label} title={label} aria-haspopup="dialog"
        onClick={() => setOpen(true)}>
        <Icon name="bell" size={18} />
        {unread > 0 && (
          <span className={s.badge} aria-hidden="true" />
        )}
      </button>
      <NotificationsSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** The bell's name and the unread count (the phone menu shows both). */
export function useUnread(): { label: string; unread: number } {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const n = bellNotes(data, state).filter((x) => x.unread).length;
  return { unread: n, label: n === 0 ? t("inbox.notes")
    : t("inbox.notesUnread", { count: n }) };
}

/** The notifications sheet, opened by the bell or the phone menu. */
export function NotificationsSheet(p: { open: boolean; onClose(): void }) {
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [showCleared, setShowCleared] = useState(false);
  const [asking, setAsking] = useState(false);
  const setOpen = (v: boolean): void => {
    if (!v) p.onClose();
  };
  const all = inboxNotes(data, state);
  const clearedIds = new Set(state.notesCleared);
  const live = all.filter((x) => !clearedIds.has(x.id));
  const clearedCount = all.length - live.length;
  const shown = showCleared ? all : live;
  const plan = clearPlan(live);
  const clearNow = (): void => {
    setAsking(false);
    if (plan.clear.length === 0) return;
    dispatch({ type: "notes-clear", ids: plan.clear });
    toast.show(t("inbox.clearToast"), () =>
      dispatch({ type: "notes-restore", ids: plan.clear }));
  };
  return (
    <>
      <Sheet open={p.open} title={t("inbox.notes")}
        onClose={() => setOpen(false)}>
        {shown.length === 0
          ? <p className={pg.empty}>{t("inbox.notesEmpty")}</p>
          : (
            <Card pad="md">
              <ul className={pg.notes}>
                {shown.map((x) => {
                  const cleared = clearedIds.has(x.id);
                  return (
                    <li key={x.id} data-unread={x.unread}
                      data-cleared={cleared}
                      className={`${pg.note} ${pg.rowLink}`}>
                      {/* The title's link covers the whole notification. */}
                      <a className={`${pg.noteTitle} ${pg.stretched}`}
                        href={itemHref("notification", x.id)} onClick={() => {
                          dispatch({ type: "notes-read", ids: [x.id] });
                          setOpen(false);
                        }}>{titleIn(x, lang)}</a>
                      {x.source.kind === "issue" &&
                        x.href === hrefOf("pay-run", "fix") && (
                        <RedFlag>{t("flags.wStop")}</RedFlag>)}
                      <span className={pg.body}>{amountsHidden(state)
                        ? maskMoney(textIn(x, x.body, lang))
                        : textIn(x, x.body, lang)}</span>
                      {x.via !== null && (
                        <span className={pg.meta}>{x.via}</span>
                      )}
                      <span className={pg.meta}>
                        {x.agoText}
                        {x.unread && (
                          <span className="visually-hidden">
                            {`, ${t("inbox.unread")}`}
                          </span>
                        )}
                      </span>
                      {cleared && (
                        <button type="button"
                          className={`${b.btn} ${b.secondary}`}
                          onClick={() => dispatch({ type: "notes-restore",
                            ids: [x.id] })}>
                          {t("inbox.restore")}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        {(plan.clear.length > 0 || clearedCount > 0) && (
          <div className={pg.sheetFoot}>
            {asking && (
              <p className={pg.body} role="alert">
                {t("inbox.clearAsk", { count: plan.stayingUnread.length })}
              </p>
            )}
            {plan.clear.length > 0 && !asking && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => (plan.stayingUnread.length > 0
                  ? setAsking(true) : clearNow())}>
                {t("inbox.clearAll")}
              </button>
            )}
            {asking && (
              <>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={clearNow}>
                  {t("inbox.clearGo")}
                </button>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => setAsking(false)}>
                  {t("inbox.clearCancel")}
                </button>
              </>
            )}
            {clearedCount > 0 && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                aria-pressed={showCleared}
                onClick={() => setShowCleared(!showCleared)}>
                {showCleared ? t("inbox.hideCleared")
                  : t("inbox.showCleared")}
              </button>
            )}
          </div>
        )}
      </Sheet>
    </>
  );
}
