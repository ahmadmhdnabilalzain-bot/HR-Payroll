import "@fontsource/ibm-plex-sans/300.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans-arabic/300.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "./theme/tokens.css";
import "./theme/base.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ApiProvider } from "./api/ApiProvider";
import { bootApi } from "./api/boot";
import { loadDemoSource } from "./demo/data/load";
import { loadRunSource } from "./demo/data/run-load";
import { loadPayFx } from "./payfx/load";
import { loadPrefs } from "./lib/prefs";
import { DemoProvider } from "./demo/state";
import { LocaleProvider } from "./i18n/LocaleProvider";
import { loadArabic } from "./i18n/t";
import { SessionClockContext } from "./session/clock";
import type { Clock } from "./session/machine";
import { SessionReminder } from "./session/SessionReminder";
import { showBootFailure } from "./shell/bootFailure";
import { LoadOk, RootBoundary } from "./shell/RootBoundary";
import { ThemeProvider } from "./theme/ThemeProvider";
import { ToastProvider } from "./ui/Toast";
import { startMonitor } from "./monitor/init";

/** The real time, read here and nowhere else (the boundaries test);
 * the sign-out reminder takes it from context. */
const CLOCK: Clock = {
  now: () => Date.now(),
  after: (fn, ms) => {
    const h = setTimeout(fn, ms);
    return () => clearTimeout(h);
  },
};

/**
 * A tab left open across a redeploy asks for chunks that are gone:
 * reload once to get the new build. A flag with a time stops a loop
 * when the chunk is missing for another reason (10 s window).
 */
window.addEventListener("vite:preloadError", () => {
  const KEY = "preloadReloadAt";
  try {
    const last = Number(sessionStorage.getItem(KEY));
    if (Number.isFinite(last) && Date.now() - last < 10_000) return;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Blocked storage: no flag to keep, so no reload (never a loop).
    return;
  }
  location.reload();
});

/*
 * The client demo runs entirely in the browser: fictional data from
 * `@payroll/demo-data`, no network calls, nothing sent; a tab keeps
 * its own story (demo/persist.ts). The API client groundwork
 * (src/api) stays for the real product.
 */
void startMonitor();

/** Mock unless VITE_API_MODE says `http` (or `live`); see api/boot.ts. */
const API = bootApi({
  env: import.meta.env as Record<string, string | undefined>,
  search: location.search,
  clock: () => new Date(Date.now()).toISOString(),
});

const root = document.getElementById("root");
try {
  // Arabic is one more chunk, awaited only for a saved Arabic choice so
  // the first Arabic paint is Arabic. A failed chunk falls back to
  // English text (t.ts) rather than a boot failure.
  const arabic = loadPrefs().lang === "ar"
    ? loadArabic().catch(() => undefined) : undefined;
  const [source] = await Promise.all([loadDemoSource(), loadRunSource(),
    loadPayFx(), arabic]);
  if (root !== null) {
    // A throw React cannot hand to a boundary (the locale provider, the
    // panel itself) ends here, not in a blank page.
    createRoot(root, { onUncaughtError: (e) => showBootFailure(e) }).render(
      <StrictMode>
        <LocaleProvider>
          <RootBoundary>
            <ThemeProvider>
              <DemoProvider source={source}>
                <ToastProvider>
                  <ApiProvider api={API}>
                    <SessionClockContext.Provider value={CLOCK}>
                      <App />
                      <SessionReminder />
                    </SessionClockContext.Provider>
                  </ApiProvider>
                </ToastProvider>
              </DemoProvider>
            </ThemeProvider>
            <LoadOk />
          </RootBoundary>
        </LocaleProvider>
      </StrictMode>,
    );
  }
} catch (error) {
  showBootFailure(error);
}
