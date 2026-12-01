import { PACKS, resolvePack } from "@payroll/tenant";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { Suspense, useEffect, useState, type ComponentType } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi }
  from "vitest";
import { leakRoutes } from "../../e2e/leak-routes";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { parseHash } from "../../src/demo/route";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { GRANTS } from "../../src/nav/seats";
import { useFreshStory } from "./story";
import { loadViews } from "./views";
import { RouteBoundary } from "../../src/shell/RouteBoundary";
import { setTenantConfig } from "../../src/tenant/tenant";
import { ToastProvider } from "../../src/ui/Toast";
import { VIEWS, type ViewProps } from "../../src/views";

/**
 * No tenant can crash the shell: the first paint of every route the
 * leak scan lists draws words and never reaches the crash panel. The
 * routes are the registry's own (tests/unit/leak-routes.test.ts keeps
 * the lists equal to it). A route is drawn once, as the first seat
 * that lists it: the throw came from the data (a tenant's feed held a
 * row the page had no word for), not from who looked.
 *
 * Found by this test's first run: `#/doc` on Najma read the title of a
 * document kind that an insurer's regulated-role row does not have.
 */
/** Every screen source that loads as its own chunk (`*load.ts`). */
const LOADERS = import.meta.glob<Record<string, unknown>>(
  "../../src/**/*load.ts", { eager: true });

/** Starts each of them, as main.tsx does for the pay run, so no page
 * is left waiting for its data in a test that never idles. */
async function loadSources(): Promise<void> {
  const started: Promise<unknown>[] = [];
  for (const [file, m] of Object.entries(LOADERS)) {
    if (file.endsWith("/data/load.ts")) continue;
    for (const [name, f] of Object.entries(m)) {
      if (/^load[A-Z]/.test(name) && typeof f === "function" &&
        f.length === 0 && name !== "loadPrefs") {
        const r: unknown = (f as () => unknown)();
        if (r instanceof Promise) started.push(r);
      }
    }
  }
  await Promise.all(started);
}

const FIRST = ["hr", "gm", "manager", "employee", "it"];

const seatOf = (name: string): { role: Role; grants: string[] } => {
  const g = GRANTS.find((x) => x.id === name);
  return g === undefined ? { role: name as Role, grants: [] }
    : { role: g.baseRole as Role, grants: [g.id] };
};

function SignedIn(p: { seat: { role: Role; grants: string[] };
  children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.seat.role, meId: null,
      seatGrants: p.seat.grants, readOnly: false } as never);
    setReady(true);
  }, [dispatch, p.seat]);
  return ready ? <>{p.children}</> : null;
}

/** Each route once, with the first seat (in `FIRST` order, then the
 * rest) whose list holds it. */
function plan(tenant: string): { hash: string; seat: string }[] {
  const all = leakRoutes(tenant === "zarqan" ? null : tenant);
  const order = [...FIRST, ...Object.keys(all)
    .filter((k) => !FIRST.includes(k))];
  const seen = new Set<string>();
  const out: { hash: string; seat: string }[] = [];
  for (const seat of order) {
    for (const hash of all[seat] ?? []) {
      if (seen.has(hash)) continue;
      seen.add(hash);
      out.push({ hash, seat });
    }
  }
  return out;
}

/**
 * One tenant per test file: the run and report sources are built once
 * per page load (as in the browser, where the tenant is fixed), so a
 * second tenant in one module registry would read the first's.
 */
export function firstPaintOf(tenant: string): void {
  describe(`first paint of every route: ${tenant}`, () => {
    useFreshStory();
    // What jsdom lacks and a browser has (the same stand-ins as
    // no-animate.test.tsx): they draw nothing and throw nothing.
    beforeAll(() => {
      class Observer {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
        takeRecords(): [] {
          return [];
        }
      }
      vi.stubGlobal("ResizeObserver", Observer);
      vi.stubGlobal("scrollTo", () => undefined);
      vi.stubGlobal("matchMedia", (q: string) => ({ matches: false,
        media: q, onchange: null, addListener: () => undefined,
        removeListener: () => undefined, addEventListener: () => undefined,
        removeEventListener: () => undefined, dispatchEvent: () => false }));
    });
    beforeAll(loadViews, 300_000);
    afterAll(() => vi.unstubAllGlobals());
    afterEach(() => {
      cleanup();
      setTenantConfig(null);
    });

    it("no route throws or draws blank", async () => {
      if (tenant !== "zarqan") {
        const r = resolvePack(PACKS[tenant]!);
        if (!r.ok) throw new Error(JSON.stringify(r.problems));
        setTenantConfig(r.config);
      }
      const source = buildDemoSource();
      await loadSources();
      const bad: string[] = [];
      const why = new Map<string, string>();
      const log = vi.spyOn(console, "error").mockImplementation(
        (...a: unknown[]) => {
          const [head, err] = a;
          if (typeof head === "string" && head.startsWith("Page error at ")
            && err instanceof Error) {
            why.set(head.slice(14), err.message);
          }
        });
      for (const { hash, seat } of plan(tenant)) {
        location.hash = hash;
        const route = parseHash(hash);
        const View = (VIEWS[route.section] ?? VIEWS.home) as
          ComponentType<ViewProps>;
        // Rendered inside an async act: a page whose code is still
        // arriving suspends, and React resumes it only once the act
        // scope has been awaited (a sync act would never resume it).
        let rendered: ReturnType<typeof render> | undefined;
        await act(async () => {
          rendered = render(
            <LocaleProvider><DemoProvider source={source}>
              <ToastProvider><SignedIn seat={seatOf(seat)}>
                <RouteBoundary resetKey={hash}>
                  <Suspense fallback={null}>
                    <View rest={route.rest} />
                  </Suspense>
                </RouteBoundary>
              </SignedIn></ToastProvider></DemoProvider></LocaleProvider>);
        });
        const { container, unmount } = rendered!;
        try {
          await waitFor(() => {
            const crashed = container.querySelector("[data-crash]");
            const words = (container.textContent ?? "")
              .replace(/Loading[^A-Z]*/g, "").trim();
            if (crashed === null && (words.length < 20 ||
              container.querySelector("[aria-busy=true]") !== null)) {
              throw new Error("still drawing");
            }
          }, { timeout: 20000, interval: 25 });
        } catch {
          bad.push(`${tenant} ${seat} ${hash}: blank`);
        }
        if (container.querySelector("[data-crash]") !== null) {
          bad.push(`${tenant} ${seat} ${hash}: crash panel, ` +
            `${why.get(hash)}`);
        }
        unmount();
      }
      log.mockRestore();
      expect(bad).toEqual([]);
    }, 1_800_000);
  });
}
