import { useEffect, useRef, useState } from "react";
import { useSignOut, useSwitchRole } from "../demo/actions";
import { hrefOf } from "../demo/route";
import { accessChains } from "../demo/access-chain";
import { personaOf } from "../demo/sign-in";
import { seatOf, seatWords, type Viewer } from "../nav/seats";
import { seatHolders, seatRole } from "../demo/seats";
import { mayOpen } from "../nav/registry";
import { personOf } from "../demo/derive";
import { resetStory } from "../demo/persist";
import { useDemo, type Role } from "../demo/state";
import type { MessageKey } from "../i18n/t";
import { useLocale } from "../i18n/LocaleProvider";
import { NotificationsSheet, useUnread } from "../home/inbox/Notifications";
import { useTheme } from "../theme/ThemeProvider";
import { Avatar } from "../ui/Avatar";
import { Icon } from "../ui/Icon";
import { usePresence } from "../ui/presence";
import { DensityMenuItem } from "../prefs/useDensity";
import { UndoMenuItem } from "../ux/shell/UndoMenuItem";
import pm from "./PersonMenu.module.css";
import { useSignInGate } from "./sign-in-gate";
import s from "./TopBar.module.css";

export const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];

export const ROLE_KEY: Record<Role, MessageKey> = { hr: "shell.roleHr",
  gm: "shell.roleGm", it: "shell.roleIt", manager: "shell.roleManager",
  employee: "shell.roleEmployee" };

/** The signed-in person's own pages: their profile (the directory
 * page, else "my details") and the access request, where allowed. */
export function personLinks(role: Viewer, id: string): { profile: string |
  null; access: string | null } {
  const people = { section: "people" as const, rest: [id] };
  const mine = { section: "me" as const, rest: ["change-details"] };
  const access = { section: "me" as const, rest: ["access-request"] };
  return {
    profile: mayOpen(role, people) ? hrefOf("people", id)
      : mayOpen(role, mine) ? hrefOf("me", "change-details") : null,
    access: mayOpen(role, access) ? hrefOf("me", "access-request") : null,
  };
}

/**
 * The person menu: who is signed in (the person is from the data), their
 * profile, the access request and Sign out; then "Demo: switch person"
 * with the five people of the story. On a phone this is the one
 * overflow menu: notifications, hide amounts and theme sit on top (the
 * bar shows only the logo, search and this avatar, with the unread dot).
 */
export function RoleMenu() {
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const switchRole = useSwitchRole();
  const signOut = useSignOut();
  const gate = useSignInGate();
  const held = seatHolders(data);
  const { resolved, setPref } = useTheme();
  const bell = useUnread();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(false);
  const dark = resolved === "dark";
  const box = useRef<HTMLDivElement>(null);
  // The menu fades out over --dur-fast before it leaves (inert).
  const menu = usePresence(open, 140);
  useEffect(() => {
    if (!open) return undefined;
    const off = (e: Event): void => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setOpen(false);
    };
    addEventListener("pointerdown", off);
    addEventListener("keydown", esc);
    return () => {
      removeEventListener("pointerdown", off);
      removeEventListener("keydown", esc);
    };
  }, [open]);
  const roleLabel = (r: Role): string => t(ROLE_KEY[r]);
  const seatLabel = state.seatGrants.length > 0
    ? seatWords(state.seatGrants, lang) : roleLabel(state.role);
  const me = data.employee(personOf(data, state.role));
  const myName = me.name[lang];
  const links = personLinks(seatOf(state), me.id);
  const toSign = accessChains(data, state).filter((r) =>
    r.chain.next?.personId === me.id).length;
  const close = (): void => setOpen(false);
  return (
    <div className={s.role} ref={box}>
      <button type="button" className={s.roleBtn} aria-haspopup="menu"
        aria-expanded={open} onClick={() => setOpen(!open)}>
        <Avatar id={me.id} name={me.name.en} size="xs" />
        {bell.unread > 0 && <span className={s.dot} aria-hidden="true" />}
        {/* The name reads "Signed in as Fatima Al Ketbi, HR manager";
          * on a phone the words hide and only the avatar shows. */}
        <span className={`${s.roleText} ${pm.who}`}>
          <span className={pm.whoLead}>{t("shell.signedInLead")} </span>
          <span>{myName}</span>
        </span>
        <span className="visually-hidden">
          <span className={pm.phoneName}>{t("shell.signedInAs",
            { name: myName })}</span>
          {`, ${seatLabel}`}</span>
        <Icon name="chevronDown" size={14} />
      </button>
      {menu.mounted && (
        <div className={`${s.menu} ${pm.menu}`} role="menu"
          data-leaving={menu.leaving}
          data-vt="role-menu"
          inert={menu.leaving} aria-hidden={menu.leaving || undefined}
          aria-label={t("shell.signedInAs", { name: myName })}>
          <div className={s.phoneOnly} role="group"
            aria-label={t("shell.phoneTools")}>
            <button type="button" role="menuitem" className={s.menuItem}
              onClick={() => {
                setOpen(false);
                setNotes(true);
              }}>
              <Icon name="bell" size={18} />
              <span className={s.menuText}>{bell.label}</span>
              {bell.unread > 0 && (
                <span className={s.menuCount} aria-hidden="true">
                  {bell.unread}
                </span>
              )}
            </button>
            <button type="button" role="menuitemcheckbox"
              aria-checked={state.hideAmounts} className={s.menuItem}
              onClick={() => dispatch({ type: "toggle-amounts" })}>
              <Icon name={state.hideAmounts ? "eyeOff" : "eye"} size={18} />
              <span className={s.menuText}>{t("shell.hideAmounts")}</span>
              {state.hideAmounts && <Icon name="check" size={16} />}
            </button>
            <button type="button" role="menuitem" className={s.menuItem}
              onClick={() => {
                setPref(dark ? "light" : "dark");
                setOpen(false);
              }}>
              <Icon name={dark ? "sun" : "moon"} size={18} />
              <span className={s.menuText}>
                {dark ? t("shell.toLight") : t("shell.toDark")}
              </span>
            </button>
          </div>
          <DensityMenuItem className={s.menuItem} />
          <UndoMenuItem className={s.menuItem} onDone={close} />
          <div role="group" aria-label={t("shell.signedInAs",
            { name: myName })} className={pm.mine}>
            <p className={pm.me}>
              <span className={pm.meName}>{myName}</span>
              <span className={s.menuSub}>{`${me.role[lang]} · ` +
                seatLabel}</span>
            </p>
            {links.profile !== null && (
              <a role="menuitem" className={`${s.menuItem} ${pm.link}`}
                href={links.profile} onClick={close}>
                <Icon name="user" size={18} />
                <span className={s.menuText}>{t("shell.profile")}</span>
              </a>
            )}
            {links.access !== null && (
              <a role="menuitem" className={`${s.menuItem} ${pm.link}`}
                href={links.access} onClick={close}>
                <Icon name="file" size={18} />
                <span className={s.menuText}>{t("shell.requestRole")}</span>
              </a>
            )}
            {(toSign > 0 || state.role !== "employee") && (
              <a role="menuitem" className={`${s.menuItem} ${pm.link}`}
                href={hrefOf("home", "sign")} onClick={close}>
                <Icon name="check" size={18} />
                <span className={s.menuText}>{t("shell.toSign")}</span>
                {toSign > 0 && <span className={s.menuCount}>{toSign}</span>}
              </a>
            )}
            <button type="button" role="menuitem" className={s.menuItem}
              onClick={() => {
                setOpen(false);
                signOut();
              }}>
              <Icon name="arrowEnd" size={18} />
              <span className={s.menuText}>{t("shell.signOut")}</span>
            </button>
          </div>
          {/* A switch of person is a sign-in: shown only when the sign-in
              gate allows it (the lock and the code step). */}
          {gate.switchAllowed && (
          <div role="group" aria-labelledby="switch-person-head">
            <p className={s.menuHead} id="switch-person-head">
              {t("shell.switchPerson")}</p>
            {ROLES.map((r) => {
              const who = data.employee(personaOf(data, r));
              const on = state.role === r && state.meId === null;
              return (
                <button key={r} type="button" role="menuitemradio"
                  aria-checked={on} className={s.menuItem}
                  onClick={() => {
                    // Closed first: the switch's old frame holds the
                    // menu as its own layer, which fades out over
                    // --dur-fast while the page fades out (audit 2,
                    // item 7), and the new page has none.
                    setOpen(false);
                    switchRole(r);
                  }}>
                  <Avatar id={who.id} name={who.name.en} size="sm" />
                  <span className={s.menuText}>
                    <span>{roleLabel(r)}</span>
                    <span className={s.menuSub}>{who.name[lang]}</span>
                  </span>
                  {on && <Icon name="check" size={16} />}
                </button>
              );
            })}
          </div>)}
          {gate.switchAllowed && Object.keys(held).length > 0 && (
            <div role="group" aria-labelledby="switch-seat-head">
              <p className={s.menuHead} id="switch-seat-head">
                {t("shell.switchSeat")}</p>
              {Object.entries(held).map(([id, grants]) => {
                const who = data.employee(id);
                return (
                  <button key={id} type="button" role="menuitemradio"
                    aria-checked={state.meId === id} className={s.menuItem}
                    onClick={() => {
                      setOpen(false);
                      location.hash = hrefOf("home");
                      gate.enter("switch", { role: seatRole(grants),
                        meId: id, grants });
                    }}>
                    <Avatar id={who.id} name={who.name.en} size="sm" />
                    <span className={s.menuText}>
                      <span>{seatWords(grants, lang)}</span>
                      <span className={s.menuSub}>{who.name[lang]}</span>
                    </span>
                    {state.meId === id && <Icon name="check" size={16} />}
                  </button>
                );
              })}
            </div>
          )}
          <button type="button" role="menuitem" className={s.menuItem}
            onClick={() => {
              setOpen(false);
              resetStory();
            }}>
            <Icon name="undo" size={18} />
            <span className={s.menuText}>{t("shell.resetStory")}</span>
          </button>
        </div>
      )}
      <NotificationsSheet open={notes} onClose={() => setNotes(false)} />
    </div>
  );
}
