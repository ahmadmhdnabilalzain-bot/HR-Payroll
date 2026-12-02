import { useEffect, useState } from "react";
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
import { inboxNotes } from "./model";
import pg from "./inbox-pages.module.css";
import s from "./inbox.module.css";

/**
 * The bell at the right of the bar (navigation map, section 2): the
 * role's notifications in a side sheet, newest first. Opening one marks
 * it read; "Mark all as read" has an undo.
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
  const n = inboxNotes(data, state).filter((x) => x.unread).length;
  return { unread: n, label: n === 0 ? t("inbox.notes")
    : t("inbox.notesUnread", { count: n }) };
}

/** The notifications sheet, opened by the bell or the phone menu. */
export function NotificationsSheet(p: { open: boolean; onClose(): void }) {
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const setOpen = (v: boolean): void => {
    if (!v) p.onClose();
  };
  // Any move to another page (a followed link, Back, a typed address)
  // closes the sheet: it never stays open over the page it left.
  useEffect(() => {
    if (!p.open) return undefined;
    const leave = (): void => p.onClose();
    addEventListener("hashchange", leave);
    return () => removeEventListener("hashchange", leave);
  }, [p.open, p.onClose]);
  const notes = inboxNotes(data, state);
  const unread = notes.filter((x) => x.unread).map((x) => x.id);
  return (
    <>
      <Sheet open={p.open} title={t("inbox.notes")}
        onClose={() => setOpen(false)}>
        {notes.length === 0
          ? <p className={pg.empty}>{t("inbox.notesEmpty")}</p>
          : (
            <Card pad="md" container>
              <ul className={pg.notes}>
                {notes.map((x) => (
                  <li key={x.id} data-unread={x.unread}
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
                  </li>
                ))}
              </ul>
            </Card>
          )}
        {unread.length > 0 && (
          <div className={pg.sheetFoot}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                dispatch({ type: "notes-read", ids: unread });
                toast.show(t("inbox.readToast"), () =>
                  dispatch({ type: "notes-unread", ids: unread }));
              }}>
              {t("inbox.markAllRead")}
            </button>
          </div>
        )}
      </Sheet>
    </>
  );
}
