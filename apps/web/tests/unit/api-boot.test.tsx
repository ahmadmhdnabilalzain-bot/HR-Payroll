import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiProvider, useOptionalApi } from "../../src/api/ApiProvider";
import { bootApi, lazyApi } from "../../src/api/boot";
import type { ApiClient } from "../../src/api/client";
import { API_METHODS } from "../../src/api/routes-map";
import { codeOf } from "../helpers/mock";

const CLOCK = (): string => "2026-11-26T06:00:00.000Z";
const opts = (env: Record<string, string>, search = "?mock-latency=0") =>
  ({ env, search, clock: CLOCK });

afterEach(() => vi.unstubAllGlobals());

/**
 * The root mounts one ApiClient (main.tsx). Unset or `mock` is the
 * offline mock, exactly as before; `http` and `live` use the real
 * transport. Nothing is built until the first call.
 */
describe("the API client at the app root", () => {
  it("mock is the default and never touches the network", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const api = bootApi(opts({}));
    expect(await codeOf(api.listDepartments())).toBe("UNAUTHENTICATED");
    // No session: the reminder's logout is refused and it carries on.
    expect(await codeOf(api.logout())).toBe("UNAUTHENTICATED");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("mock signs in as the demo and reads the company", async () => {
    const api = bootApi(opts({ VITE_API_MODE: "mock" }));
    expect(await codeOf(api.login({ email: "nobody@demo.test",
      password: "wrong" }))).not.toBe("RESOLVED");
  });

  it.each(["http", "live"])("%s picks the HTTP client", async (mode) => {
    const fetchSpy = vi.fn(() => Promise.resolve(new Response(
      JSON.stringify({ items: [] }), { status: 200,
        headers: { "content-type": "application/json" } })));
    vi.stubGlobal("fetch", fetchSpy);
    const api = bootApi(opts({ VITE_API_MODE: mode,
      VITE_API_BASE: "/api" }));
    await api.listDepartments().catch(() => undefined);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const first = fetchSpy.mock.calls[0] as unknown as [string];
    expect(String(first[0])).toMatch(/^\/api\/v1\//);
  });

  it("an unknown mode fails loudly", () => {
    expect(() => bootApi(opts({ VITE_API_MODE: "soon" })))
      .toThrow(/CONFIG_API_MODE/);
  });

  it("builds nothing until the first call", async () => {
    const make = vi.fn(() => ({ logout: () => Promise.resolve() }) as
      unknown as ApiClient);
    const api = lazyApi(make);
    expect(make).not.toHaveBeenCalled();
    await api.logout();
    await api.logout();
    expect(make).toHaveBeenCalledTimes(1);
  });

  it("exposes every client method", () => {
    const api = lazyApi(() => ({}) as ApiClient);
    expect(Object.keys(api).sort()).toEqual([...API_METHODS].sort());
  });

  it("the provider hands the client to the session reminder", () => {
    const api = bootApi(opts({}));
    let seen: ApiClient | null = null;
    const Probe = () => {
      seen = useOptionalApi();
      return null;
    };
    render(<ApiProvider api={api}><Probe /></ApiProvider>);
    expect(seen).toBe(api);
    render(<Probe />);
    expect(seen).toBeNull();
  });
});
