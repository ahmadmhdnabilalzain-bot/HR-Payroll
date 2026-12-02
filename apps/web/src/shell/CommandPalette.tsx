import type { Fils } from "@payroll/engine";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useRunApproval, useSwitchRole } from "../demo/actions";
import { formatMonthName } from "../i18n/format";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { useTheme } from "../theme/ThemeProvider";
import { navigate } from "../demo/route";
import { interpret } from "../reports/ask/interpret";
import { useAskContext } from "../reports/ask/useAsk";
import { VIEWS } from "../views";
import { areasFor, routeOf, WORD, WORD_ICON } from "../nav/registry";
import { ago } from "../nav/IndexSheet";
import { useNavPrefs } from "../nav/navPrefs";
import { Icon } from "../ui/Icon";
import { amountsHidden, useMaskText } from "../ui/mask";
import { Money } from "../ui/Money";
import { useModal } from "../ui/presence";
import { commands, ranked, type Command, type Group } from "./commands";
import { OPEN_COMMAND, type CommandMode } from "./commandBus";
import { demoGroupWanted, groupsFor, scopeOf, type Scope } from "./scope";
import { lastInputWasKey } from "./openedBy";
import { openInNewTab } from "./tabs/TabStrip";
import { DensityApply } from "../prefs/useDensity";
import { ActionHost } from "./actions/ActionHost";
import { usePaletteActions } from "./actions/usePaletteActions";
import a from "./actions/actions.module.css";
import s from "./CommandPalette.module.css";
import { seatOf } from "../nav/seats";

/** Opens on Cmd/Ctrl+K anywhere, and on "/" when not typing. */
export function usePaletteHotkeys(open: () => void): void {
  useEffect(() => {
    const on = (e: KeyboardEvent): void => {
      const typing = e.target instanceof HTMLElement &&
        (e.target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      const k = e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey);
      if (k || (e.key === "/" && !typing)) {
        e.preventDefault();
        open();
      }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, [open]);
}

/** Opens when a page asks (AskField, EverydayTiles' Ask, the tab "+"). */
export function usePaletteRequests(open: (mode: CommandMode) => void)
  : void {
  useEffect(() => {
    const on = (e: Event): void => {
      const m = (e as CustomEvent<CommandMode>).detail;
      open(m === "ask" || m === "tab" ? m : "go");
    };
    addEventListener(OPEN_COMMAND, on);
    return () => removeEventListener(OPEN_COMMAND, on);
  }, [open]);
}

export function CommandPalette(p: { open: boolean; onClose(): void;
  mode?: CommandMode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const shown = useModal(ref, p.open);
  // How it was opened, fixed at the opening: a key press opens it in
  // place (no rise, no stagger); a pointer press lets it rise.
  const keyed = useRef(false);
  const was = useRef(false);
  if (p.open && !was.current) keyed.current = lastInputWasKey();
  was.current = p.open;
  return (
    <>
      <dialog ref={ref} className={s.dialog} onClose={p.onClose}
        data-instant={keyed.current || undefined}
        onClick={(e) => {
          if (e.target === ref.current) p.onClose();
        }}>
        {shown && <Palette onClose={p.onClose} mode={p.mode ?? "go"}
          instant={keyed.current} />}
      </dialog>
      <ActionHost />
      <DensityApply />
    </>
  );
}

const GROUP_KEY: Record<Group, MessageKey> = { go: "nav.cmdJump",
  actions: "nav.cmdDo", people: "nav.cmdPeople", answer: "nav.cmdAnswer",
  recent: "nav.cmdRecent", demo: "demo.cmdGroup" };


const SCOPE_KEY: Record<Exclude<Scope, "all">, MessageKey> = {
  actions: "nav.cmdScopeActions", people: "nav.cmdScopePeople",
  pages: "nav.cmdScopePages", ask: "nav.cmdScopeAsk" };

function Palette(p: { onClose(): void; mode: CommandMode;
  instant: boolean }) {
  const { lang, t, setLang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const { resolved, setPref } = useTheme();
  const switchRole = useSwitchRole();
  const run = useRunApproval();
  const nav = useNavPrefs();
  const mask = useMaskText();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(p.mode === "ask" ? "?" : "");
  const [at, setAt] = useState(0);
  // Keyboard opens skip the rise (no animation on a keyboard action,
  // concept D); rows stagger in 20 ms apart only when a pointer opened
  // it, and not on every keystroke.
  const [entering, setEntering] = useState(!p.instant);
  useEffect(() => {
    const el = input.current;
    el?.setSelectionRange(el.value.length, el.value.length);
    const id = setTimeout(() => setEntering(false), 400);
    return () => clearTimeout(id);
  }, []);
  const listId = useId();
  const all = useMemo(() => commands({ data, state, dispatch, t, lang,
    toggleTheme: () => setPref(resolved === "dark" ? "light" : "dark"),
    toggleLang: () => setLang(lang === "en" ? "ar" : "en"), switchRole,
    areas: areasFor(seatOf(state)).map((a) => ({ id: a.id,
      label: a.label[lang], icon: WORD_ICON[a.section],
      hint: t(WORD[a.section]), keywords: `${a.label.en} ${a.label.ar} ` +
        `${a.keywords ?? ""}`, route: routeOf(a, { data, state }) })),
    peopleShown: VIEWS.people !== undefined,
    payRunShown: VIEWS["pay-run"] !== undefined,
    timeOffShown: VIEWS["time-off"] !== undefined, run,
    month: formatMonthName(data.headline().runMonth, lang) }),
  [data, state, dispatch, t, lang, resolved, setPref,
    setLang, switchRole, run]);
  const ask = useAskContext();
  const { scope, text } = scopeOf(query);
  // X34: words that name a report give an answer, set to the month or
  // cost centre named. Two words at least (one with the "?" scope), so
  // one-word searches keep finding pages first.
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const asked = words < (scope === "ask" ? 1 : 2) ? null
    : interpret(text, ask);
  const fig = asked?.kind === "match"
    ? figureOf(asked.target.id, data.headline()) : null;
  const answer: Command[] = asked?.kind !== "match" ? [] : [{
    id: "ask-report", group: "answer", icon: "file",
    label: `${asked.target.label}${asked.filterText === ""
      ? "" : `, ${asked.filterText}`}`,
    hint: t(WORD.reports), keywords: "",
    ...(asked.note === "" ? {} : { detail: asked.note }),
    href: `#/reports/${asked.rest.map(encodeURIComponent).join("/")}`,
    source: asked.target.label,
    ...(fig === null ? {} : { figure: fig }),
    run: () => navigate("reports", ...asked.rest) }];
  const act = usePaletteActions(text);
  const recent: Command[] = nav.recent.filter((r) => text.trim() === "" ||
    r.label.toLowerCase().includes(text.trim().toLowerCase()))
    .slice(0, text.trim() === "" ? 4 : 3).map((r) => ({
      id: `recent:${r.href}`, group: "recent", icon: "file",
      label: r.label, hint: ago(r.at, lang), keywords: "", href: r.href,
      run: () => { location.hash = r.href; } }));
  const hits = ranked(all, text);
  // Demo switches come last, and only when asked for by name or when
  // the real results are few: a typed person's name never leads with one.
  const realShown = answer.length + act.commands.length +
    hits.filter((c) => c.group !== "demo").length;
  const demoWanted = demoGroupWanted(text, realShown);
  const byGroup: Record<Group, Command[]> = { answer,
    actions: [...act.commands, ...hits
      .filter((c) => c.group === "actions")],
    people: hits.filter((c) => c.group === "people"),
    go: hits.filter((c) => c.group === "go"), recent,
    demo: demoWanted ? hits.filter((c) => c.group === "demo") : [] };
  const order = groupsFor(scope, text, act.commands.length > 0);
  const ordered = order.flatMap((g) => byGroup[g]);
  const shown = ordered;
  const cur = shown[at];
  const newTabMode = p.mode === "tab";
  const pick = (c: Command | undefined, tab = newTabMode): void => {
    if (c === undefined) return;
    p.onClose();
    // After the dialog has closed and handed focus back, so a command
    // that moves focus (open issue, decide) keeps it.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (tab && c.href !== undefined) openInNewTab(c.href);
      else c.run();
    }));
  };
  const onKey = (e: React.KeyboardEvent): void => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = shown.length;
      if (n > 0) setAt((at + (e.key === "ArrowDown" ? 1 : n - 1)) % n);
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(cur, newTabMode || e.metaKey || e.ctrlKey);
    }
  };
  const detail = cur?.detail === undefined ? undefined : mask(cur.detail);
  return (
    <div className={s.box} onKeyDown={onKey}>
      <div className={s.field}>
        <Icon name="search" size={18} />
        {scope !== "all" && (
          <span className={s.scope}>{t(SCOPE_KEY[scope])}</span>
        )}
        {newTabMode && <span className={s.scope}>{t("nav.cmdNewTab")}</span>}
        <input ref={input} className={s.input} autoFocus value={query}
          placeholder={t("nav.cmdField")} data-no-dirty=""
          aria-label={t("shell.paletteLabel")} role="combobox"
          aria-expanded="true" aria-controls={listId}
          aria-activedescendant={cur ? `${listId}-${at}` : undefined}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(0);
          }} />
        {/* i18n-ok: keycap legend */}
        <kbd className={s.esc}>Esc</kbd>
      </div>
      <div className={s.cols}>
        <div id={listId} role="listbox" className={s.list}
          data-entering={entering} aria-label={t("shell.paletteLabel")}>
          {shown.length === 0 && (
            <p className={s.empty}>{t("shell.paletteEmpty")}</p>
          )}
          {shown.length === 0 && act.suggest(text).length > 0 && (
            <div className={a.suggest}>
              {act.suggest(text).map((x) => (
                <button key={x} type="button" onClick={() => {
                  setQuery(x);
                  setAt(0);
                }}>{x}</button>
              ))}
            </div>
          )}
          {order.map((g) => {
            const items = byGroup[g];
            if (items.length === 0) return null;
            return (
              <div key={g} role="group" aria-label={t(GROUP_KEY[g])}>
                <p className={s.group} aria-hidden="true">
                  {t(GROUP_KEY[g])}
                </p>
                {items.map((c) => {
                  const i = shown.indexOf(c);
                  return (
                    <div key={c.id} id={`${listId}-${i}`} role="option"
                      aria-selected={i === at} className={s.item}
                      style={{ "--i": Math.min(i, 12) } as CSSProperties}
                      onMouseMove={() => setAt(i)}
                      onClick={(e) => pick(c, newTabMode || e.metaKey ||
                        e.ctrlKey)}>
                      <Icon name={c.icon} />
                      <span className={s.label}>{c.label}</span>
                      {c.hint !== "" && (
                        <span className={s.hint}>{c.hint}</span>
                      )}
                      <kbd className={s.enter} aria-hidden="true">↵</kbd>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
        <aside className={s.preview} aria-label={t("nav.cmdPreview")}>
          {cur === undefined ? (
            <p className={s.previewNone}>{t("nav.cmdNoPreview")}</p>
          ) : (
            <Preview c={cur} detail={detail} id={`${listId}-detail`}
              onOpen={(tab) => pick(cur, tab)} />
          )}
        </aside>
      </div>
      <div className={s.foot} aria-hidden="true">
        <span><kbd>↑</kbd><kbd>↓</kbd>{t("shell.keyMove")}</span>
        <span><kbd>↵</kbd>{t("shell.keyOpen")}</span>
        <span><kbd>&gt;</kbd>{t("nav.cmdKeyDo")}</span>
        <span><kbd>@</kbd>{t("nav.cmdKeyPeople")}</span>
        <span><kbd>/</kbd>{t("nav.cmdKeyPages")}</span>
        <span><kbd>?</kbd>{t("nav.cmdKeyAsk")}</span>
        <span className={s.source}>{t("nav.cmdSource")}</span>
      </div>
    </div>
  );
}

/** The one number an answer can lead with (company pay: HR and GM only,
 * who are the only ones offered answers). */
function figureOf(id: string, h: { netTotalFils: Fils;
  sifTotalFils: Fils }): Fils | null {
  if (id === "reports.summary") return h.netTotalFils;
  if (id === "reports.files") return h.sifTotalFils;
  return null;
}

/**
 * The right pane: what the highlighted result is and what it will do,
 * before anything opens. An answer leads with its figure (masked by
 * Hide amounts like every figure) and its source; "Open" and "In a new
 * tab" act on the same result.
 */
function Preview(p: { c: Command; detail: string | undefined; id: string;
  onOpen(tab: boolean): void }) {
  const { t } = useLocale();
  const { state } = useDemo();
  const c = p.c;
  const group = t(GROUP_KEY[c.group]);
  return (
    <div className={s.previewBody} key={c.id}>
      <p className={s.previewKind}>{group}</p>
      <h3 className={s.previewTitle}>{c.label}</h3>
      {c.figure !== undefined && (
        <p className={s.previewFigure}><Money value={c.figure} size="lg" />
        </p>
      )}
      {c.figure !== undefined && amountsHidden(state) && (
        <p className={s.previewNote}>{t("nav.cmdPreviewHidden")}</p>
      )}
      {p.detail !== undefined && (
        <p className={`${s.previewText} ${a.detail}`} id={p.id}>
          {p.detail}</p>
      )}
      {c.source !== undefined && (
        <p className={s.previewNote}>
          {t("nav.cmdPreviewSource", { source: c.source })}</p>
      )}
      {c.href !== undefined && (
        <div className={s.previewActions}>
          <button type="button" className={s.open}
            onClick={() => p.onOpen(false)}>
            {t("nav.cmdOpen")}<kbd aria-hidden="true">↵</kbd>
          </button>
          <button type="button" className={s.openTab}
            onClick={() => p.onOpen(true)}>{t("nav.cmdNewTab")}</button>
        </div>
      )}
    </div>
  );
}
