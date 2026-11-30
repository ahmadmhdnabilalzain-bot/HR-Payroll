import { ADAPTERS, parsePunches } from "@payroll/time-client/devices";
import { describe, expect, it } from "vitest";
import {
  feedAdapterById,
  feedAdapters,
  PUSH_ADAPTER_ID,
  PUSH_FEED_ENABLED,
  pushAdapter,
} from "../../src/devices/push-feed";

const AS_OF = "2026-10-28";
const A = pushAdapter(AS_OF);

describe("the generic push feed adapter", () => {
  it("is off by default and leaves today's adapters alone", () => {
    expect(PUSH_FEED_ENABLED).toBe(false);
    expect(feedAdapters(AS_OF)).toBe(ADAPTERS);
    expect(feedAdapterById(PUSH_ADAPTER_ID, AS_OF)).toBeNull();
    expect(feedAdapterById("northgate", AS_OF)?.id).toBe("northgate");
  });
  it("is offered when switched on", () => {
    expect(feedAdapters(AS_OF, true).map((a) => a.id))
      .toEqual([...ADAPTERS.map((a) => a.id), PUSH_ADAPTER_ID]);
    expect(feedAdapterById(PUSH_ADAPTER_ID, AS_OF, true)?.id)
      .toBe(PUSH_ADAPTER_ID);
  });
  it("reads a pushed line into a normal punch", () => {
    expect(A.parseLine("0017\t2026-10-27 07:45:12\t0\t1")).toEqual({
      deviceCode: "PUSH-01", badge: "0017", at: "2026-10-27T07:45:12",
      direction: "in" });
    expect(A.parseLine("0017\t2026-10-27 16:30:05\t1\t1"))
      .toMatchObject({ direction: "out" });
    expect(A.parseLine("0017\t2026-10-27 16:30:05"))
      .toMatchObject({ direction: null });
  });
  it("names the problem as a line code", () => {
    expect(A.parseLine("garbage")).toBe("fields");
    expect(A.parseLine("0017\tyesterday")).toBe("time");
    expect(A.parseLine("0017\t1999-01-01 08:00:00")).toBe("date");
    expect(A.parseLine("0017\t2026-12-30 08:00:00")).toBe("time");
    expect(A.parseLine("bad-code\t2026-10-27 08:00:00")).toBe("badge");
  });
  it("works through the existing parser and its detection", () => {
    const text = A.sample.join("\n") + "\nnope";
    expect(A.looks(A.sample[0]!)).toBe(true);
    const r = parsePunches(text, A);
    expect(r.punches).toHaveLength(2);
    expect(r.errors.map((e) => e.problem)).toEqual(["fields"]);
  });
});
