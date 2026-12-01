import { describe, expect, it } from "vitest";
import {
  currentEventType,
  storedEventNames,
  WEBHOOK_EVENT_RENAMES,
} from "../src/webhooks";

describe("webhook event renames", () => {
  it("maps the old pay run name to the new one", () => {
    expect(WEBHOOK_EVENT_RENAMES).toEqual({
      "pay-run.approved": "pay-run.signed-off",
    });
    expect(currentEventType("pay-run.approved")).toBe("pay-run.signed-off");
  });

  it("leaves current and unknown names unchanged", () => {
    expect(currentEventType("pay-run.signed-off")).toBe("pay-run.signed-off");
    expect(currentEventType("employee.created")).toBe("employee.created");
    expect(currentEventType("constructor")).toBe("constructor");
  });

  it("lists the type and its old names for storage", () => {
    expect(storedEventNames("pay-run.signed-off")).toEqual([
      "pay-run.signed-off", "pay-run.approved"]);
    expect(storedEventNames("employee.created")).toEqual(["employee.created"]);
    expect(storedEventNames("pay-run.approved")).toEqual(["pay-run.approved"]);
  });
});
