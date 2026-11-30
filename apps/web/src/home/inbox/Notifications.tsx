import { useState } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { amountsHidden, maskMoney } from "../../ui/mask";
import b from "../../ui/button.module.css";
import { Icon } from "../../ui/Icon";
import { Sheet } from "../../ui/templates";
import { itemHref } from "../../item/href";
import { textIn, titleIn } from "./lang";
import { RedFlag } from "../../hrflags/RedFlag";
import { hrefOf } from "../../demo/route";
import { inboxNotes } from "./model";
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
  // The sheet is a modal layer: a toast would sit behind it, so the
  // confirmation and its Undo stay inside the sheet.
  const [undoIds, setUndoIds] = useState<string[] | null>(null);
  const setOpen = (v: boolean): void => {
    if (!v) {
      setUndoIds(null);
      p.onClose();
    }
  };
  const notes = inboxNotes(data, state);
  const unread = notes.filter((n) => n.unread).map((n) => n.id);
  return (
    <>
      <Sheet open={p.open} title={t("inbox.notes")}
        onClose={() => setOpen(false)}>
        {notes.length === 0 ? <p className={s.empty}>{t("inbox.notesEmpty")}</p>
          : (
            <ul className={s.notes}>
              {notes.map((n) => (
                <li key={n.id} data-unread={n.unread}
                  className={`${s.note} ${s.linkRow} ${s.stretch}`}>
                  {/* The title's link covers the whole notification. */}
                  <a className={`${s.noteTitle} ${s.stretched}`}
                    href={itemHref("notification", n.id)} onClick={() => {
                      dispatch({ type: "notes-read", ids: [n.id] });
                      setOpen(false);
                    }}>{titleIn(n, lang)}</a>
                  {n.source.kind === "issue" &&
                    n.href === hrefOf("pay-run", "fix") && (
                    <RedFlag>{t("flags.wStop")}</RedFlag>)}
                  <span className={s.body}>{amountsHidden(state)
                    ? maskMoney(textIn(n, n.body, lang))
                    : textIn(n, n.body, lang)}</span>
                  {n.via !== null && (
                    <span className={s.meta}>{n.via}</span>
                  )}
                  <span className={s.meta}>
                    {n.agoText}
                    {n.unread && (
                      <span className="visually-hidden">
                        {`, ${t("inbox.unread")}`}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        {unread.length > 0 && (
          <div className={s.sheetFoot}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                dispatch({ type: "notes-read", ids: unread });
                setUndoIds(unread);
              }}>
              {t("inbox.markAllRead")}
            </button>
          </div>
        )}
        {unread.length === 0 && undoIds !== null && (
          <div className={s.sheetFoot}>
            <p className={s.meta} role="status">{t("inbox.readToast")}</p>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                dispatch({ type: "notes-unread", ids: undoIds });
                setUndoIds(null);
              }}>
              {t("inbox.undo")}
            </button>
          </div>
        )}
      </Sheet>
    </>
  );
}
