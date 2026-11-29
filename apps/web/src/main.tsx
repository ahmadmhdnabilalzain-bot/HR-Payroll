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
import { loadDemoSource } from "./demo/data/load";
import { loadRunSource } from "./demo/data/run-load";
import { loadPayFx } from "./payfx/load";
import { DemoProvider } from "./demo/state";
import { LocaleProvider } from "./i18n/LocaleProvider";
import { SessionClockContext } from "./session/clock";
import type { Clock } from "./session/machine";
import { SessionReminder } from "./session/SessionReminder";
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

/*
 * The client demo runs entirely in the browser: fictional data from
 * `@payroll/demo-data`, no network calls, nothing sent; a tab keeps
 * its own story (demo/persist.ts). The API client groundwork
 * (src/api) stays for the real product.
 */
void startMonitor();
const [source] = await Promise.all([loadDemoSource(), loadRunSource(),
  loadPayFx()]);

const root = document.getElementById("root");
if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <LocaleProvider>
        <ThemeProvider>
          <DemoProvider source={source}>
            <ToastProvider>
              <SessionClockContext.Provider value={CLOCK}>
                <App />
                <SessionReminder />
              </SessionClockContext.Provider>
            </ToastProvider>
          </DemoProvider>
        </ThemeProvider>
      </LocaleProvider>
    </StrictMode>,
  );
}
