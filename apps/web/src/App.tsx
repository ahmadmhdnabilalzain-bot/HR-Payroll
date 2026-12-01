import { lazy, Suspense, useCallback, useEffect, useRef, useState,
  type ComponentType } from "react";
import { documentTitle } from "./brand";
import { navigate, useRoute } from "./demo/route";
import { useDemo, type Role } from "./demo/state";
import { useLocale } from "./i18n/LocaleProvider";
import { usePaletteHotkeys, usePaletteRequests } from "./shell/paletteHooks";
import type { CommandMode } from "./shell/commandBus";
import { GroupTabs } from "./shell/GroupTabs";
import { Rail } from "./shell/Rail";
import { TabStrip } from "./shell/tabs/TabStrip";
import { IndexSheet } from "./nav/IndexSheet";
import { useRecent } from "./shell/useRecent";
import { Outside } from "./shell/Outside";
import { RouteBoundary } from "./shell/RouteBoundary";
import { IndicatorBar, PhoneClock } from "./clock/Bars";
import { AgentBar } from "./wfhagent/AgentBar";
import { ProgressLine } from "./ui/ProgressLine";
import clockCss from "./clock/clock.module.css";
import { LongSessionNotice } from "./session/LongSessionNotice";
import { SignIn } from "./shell/SignIn";
import { PhoneTabs, TopBar } from "./shell/TopBar";
import { mayOpen } from "./nav/registry";
import { startPrefetch } from "./demo/prefetch";
import { isOutside } from "./intel/people/parts";
import { VIEWS } from "./views";
import { markOpeningSeen, opensAtFirstLoad, useWelcome }
  from "./welcome/route";
import s from "./App.module.css";
import { seatOf } from "./nav/seats";
import { UxShell } from "./ux/shell/UxShell";
import { Loading } from "./ui/templates/Loading";

/** The opening's chunk did not load: go straight to the product. */
function NoOpening(p: { onDone: (() => void) | undefined }) {
  const { onDone } = p;
  useEffect(() => {
    if (onDone !== undefined) onDone();
    else location.hash = "#/home";
  }, [onDone]);
  return null;
}

/** Before the opening's chunk arrives: its paper, and Skip in the
 * same place as the film's own, from the very first frame. */
function OpeningCover(p: { label: string; onSkip(): void }) {
  return (
    <div className={s.cover}>
      <button type="button" className={s.skip} onClick={p.onSkip}>
        {p.label}
      </button>
    </div>
  );
}

/** The opening (#/welcome): three.js and its scenes load only here. */
type OpeningProps = { onDone: (() => void) | undefined };
const Welcome = lazy<ComponentType<OpeningProps>>(() =>
  import("./welcome/Welcome").catch(() => ({ default: NoOpening })));

/** The longest the product waits, inert, under the first opening:
 * the film is about 8.5 s; past this it shows whatever happened. */
export const OPENING_CAP_MS = 14000;
/** The chairman's read-only board loads only for him. */
const CompanyStatus = lazy(() => import("./shell/CompanyStatus"));
const CommandPalette = lazy(() => import("./shell/CommandPalette")
  .then((m) => ({ default: m.CommandPalette })));

/** The demo shell: ribbon, slim top bar, one section, the palette. */
export function App() {
  const { lang, t } = useLocale();
  const paletteSeen = useRef(false);
  // A lazy page draws its own layout's skeleton while its code arrives;
  // the bars and the rail stay outside this boundary, so they work.
  const loading = <Loading label={t("kit.loading")} />;
  const { data, state } = useDemo();
  const route = useRoute();
  const atWelcome = useWelcome();
  /* The first load plays the opening once (HR and the GM, laptops);
   * any move to a page ends it. */
  const [first, setFirst] = useState(() => state.signedIn &&
    !state.readOnly && opensAtFirstLoad(state.role, location.hash));
  /* Signed in from the sign-in screen: the opening plays now, if it
   * would have played at the first load (HR or the GM, laptop, Home). */
  const signedIn = useCallback((role: Role): void => {
    if (opensAtFirstLoad(role, location.hash)) setFirst(true);
  }, []);
  useEffect(() => {
    if (!first) return undefined;
    markOpeningSeen();
    const end = (): void => setFirst(false);
    addEventListener("hashchange", end);
    // Fail-open: a film that hangs (a stuck chunk, a lost GPU that
    // never says so) never leaves the product inert under it.
    const cap = setTimeout(end, OPENING_CAP_MS);
    return () => {
      clearTimeout(cap);
      removeEventListener("hashchange", end);
    };
  }, [first]);
  const welcome = atWelcome || first;
  /* Report and pay run chunks load ahead, once the opening is over. */
  useEffect(() => {
    if (!welcome && import.meta.env.MODE !== "test") startPrefetch();
  }, [welcome]);
  /* The one route guard: a deep link the role may not open. */
  const allowed = mayOpen(seatOf(state), route);
  const shown = route.section;
  const tunnel = shown === "pay-run" && allowed;
  const [palette, setPalette] = useState<CommandMode | null>(null);
  const open = useCallback(() => setPalette("go"), []);
  usePaletteHotkeys(open);
  usePaletteRequests(setPalette);
  useRecent(route, state.signedIn && allowed && !welcome);
  const View = VIEWS[shown] ?? VIEWS.home ?? (() => null);
  /* The tab names the page: Home, else the page's own heading. */
  const main = useRef<HTMLElement>(null);
  const atHome = route.section === "home" && route.unknown !== true;
  const home = atHome ? t("shell.navHome") : null;
  useEffect(() => {
    if (welcome) return undefined;
    const el = main.current;
    const set = (): void => {
      const page = home ?? el?.querySelector("h1")?.textContent ?? "";
      const next = documentTitle(lang, page);
      if (document.title !== next) document.title = next;
    };
    set();
    if (el === null) return undefined;
    const seen = new MutationObserver(set);
    seen.observe(el, { subtree: true, childList: true, characterData: true });
    return () => seen.disconnect();
  }, [home, lang, welcome]);
  /* The one-tap phone clock: not where the clock itself is on screen. */
  const phoneClock = !(route.section === "me" && route.rest[0] === "clock")
    && !(route.section === "home" && state.role === "employee");
  // The palette's code loads on its first open; once opened it stays
  // mounted, so its closing motion still runs.
  if (palette !== null) paletteSeen.current = true;
  const paletteEl = !paletteSeen.current ? null : (
    <Suspense fallback={null}>
      <CommandPalette open={palette !== null} mode={palette ?? "go"}
        onClose={() => setPalette(null)} />
    </Suspense>
  );
  if (route.section === "pro" && route.unknown !== true) {
    const Portal = VIEWS.pro;
    return Portal === undefined ? null : <Suspense fallback={loading}>
      <Portal rest={route.rest} /></Suspense>;
  }
  // The career page opens to anyone, signed in or not (src/postings).
  if (route.section === "careers" && route.unknown !== true) {
    const Careers = VIEWS.careers;
    return Careers === undefined ? null : <Suspense fallback={loading}>
      <Careers rest={route.rest} /></Suspense>;
  }
  // The concerns page, the leaver's survey and a data room link open
  // outside the shell (src/intel/people/parts.tsx): no sign-in, no bar.
  if (route.section === "intel" && isOutside(route.rest)) {
    const Page = VIEWS.intel;
    return Page === undefined ? null : <Suspense fallback={loading}>
      <Page rest={route.rest} /></Suspense>;
  }
  if (!state.signedIn && !atWelcome) {
    return <SignIn onSignedIn={signedIn} />;
  }
  if (state.readOnly && !atWelcome) {
    return <Suspense fallback={null}><CompanyStatus /></Suspense>;
  }
  if (atWelcome) {
    return (
      <>
        <Suspense fallback={<OpeningCover label={t("welcome.skip")}
          onSkip={() => navigate("home")} />}>
          <Welcome onDone={undefined} />
        </Suspense>
        {paletteEl}
      </>
    );
  }
  return (
    <>
      {/* At first load the opening plays over the product, which waits
        * underneath (inert) and shows as the film fades. */}
      <div className={s.shell} inert={first}>
        <button type="button" className={s.skipMain}
          onClick={() => main.current?.focus()}>
          {t("shell.skipToMain")}</button>
        <ProgressLine />
        <IndicatorBar />
        <AgentBar />
        <TopBar route={route} onSearch={open} />
        <UxShell route={route} />
        <LongSessionNotice />
        <div className={s.frame}>
          {/* The pay run is a focus page: rail and tabs fold away. */}
          {!tunnel && <Rail route={route} />}
          <div className={s.content}>
            <TabStrip route={route} on={allowed && route.unknown !== true}
              tunnel={tunnel} onNew={() => setPalette("tab")} />
            <main className={`${s.main} ${phoneClock ? clockCss.padded : ""}`}
              ref={main} tabIndex={-1}>
              <RouteBoundary resetKey={`${shown}/${route.rest.join("/")}`}>
                {route.unknown === true ? <Outside key="missing" missing /> : <>
                  {allowed && <GroupTabs route={route} />}
                  {allowed ? <Suspense fallback={loading}>
                    <View key={shown} rest={route.rest} /></Suspense>
                  : <Outside key={`outside-${shown}`} />}
                </>}
              </RouteBoundary>
            </main>
          </div>
        </div>
        <PhoneTabs route={route} />
        <IndexSheet />
        {phoneClock && <PhoneClock />}
      </div>
      {first && (
        <Suspense fallback={<OpeningCover label={t("welcome.skip")}
          onSkip={() => setFirst(false)} />}>
          <Welcome onDone={() => setFirst(false)} />
        </Suspense>
      )}
      {paletteEl}
    </>
  );
}
