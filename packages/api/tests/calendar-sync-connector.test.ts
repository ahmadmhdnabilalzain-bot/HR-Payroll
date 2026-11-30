import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { calendarConnectors, ConnectorNotConnected, demoCalendarConnector,
  NEEDS_REGISTRATION } from "../src/calendar-sync";

const e = (uid: string, start: string, end = start) => ({ uid,
  personId: "p1", start, end, title: "Out of office" as const });

describe("calendar connectors", () => {
  it("the demo calendar creates, lists, updates and deletes", async () => {
    const c = demoCalendarConnector();
    expect(c.label).toBe("Demo calendar");
    await c.create(e("u1", "2026-12-01", "2026-12-02"));
    await c.create(e("u2", "2027-02-01"));
    expect((await c.list("p1", "2026-12-01", "2026-12-31")).map((x) =>
      x.uid)).toEqual(["u1"]);
    await c.update(e("u1", "2026-12-05"));
    expect((await c.list("p1", "2026-12-01", "2026-12-31"))[0]?.start)
      .toBe("2026-12-05");
    expect(await c.remove("p1", "u1")).toBe(true);
    expect(await c.remove("p1", "u1")).toBe(false);
    await expect(c.update(e("zz", "2026-12-01"))).rejects.toThrow();
  });
  it("Google and Outlook are not connected and refuse every call",
    async () => {
      const [, g, o] = calendarConnectors();
      for (const c of [g, o]) {
        expect(c?.status()).toEqual({ connected: false,
          reason: NEEDS_REGISTRATION });
        await expect(c?.list("p1", "a", "b"))
          .rejects.toBeInstanceOf(ConnectorNotConnected);
        await expect(c?.create(e("u", "2026-12-01"))).rejects.toThrow();
      }
      expect(NEEDS_REGISTRATION).toBe(
        "Not connected: needs the client's own app registration");
    });
  it("the connector source holds no network code", () => {
    const src = readFileSync(new URL("../src/calendar-sync/connector.ts",
      import.meta.url), "utf8");
    expect(src).not.toMatch(/fetch\(|https?:\/\/|node:http|XMLHttp/);
  });
});
