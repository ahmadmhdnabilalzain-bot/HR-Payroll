import { beforeEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL } from "../../src/demo/state";
import {
  dealPort, linkText, NO_DEALS, type PortHost, type RecordPort,
} from "../../src/contracts/ports";
import { adapter } from "../../src/wiring/contracts-crm.adapter";

const host: PortHost = { d: buildDemoData(), s: INITIAL };
beforeEach(() => adapter.uninstall());

const off = (p: () => RecordPort, none: RecordPort): void => {
  expect(p()).toBe(none);
  expect(p().present).toBe(false);
  expect(p().search(host, "")).toEqual([]);
  expect(p().label(host, "anything")).toBeNull();
  expect(p().href("anything")).toBeNull();
};

describe("deal port off", () => {
  it("no picker, no label, no link, a written reference kept", () => {
    off(dealPort, NO_DEALS);
    expect(linkText(host, "deal", "", "Written deal")).toBe("Written deal");
  });
});

describe("CRM port on", () => {
  it("finds deals by name and labels them", () => {
    adapter.install();
    expect(dealPort().present).toBe(true);
    const all = dealPort().search(host, "");
    expect(all.length).toBeGreaterThan(0);
    expect(all.length).toBeLessThanOrEqual(8);
    const one = all[0]!;
    expect(dealPort().label(host, one.id)).toBe(one.label);
    const hit = dealPort().search(host, one.label.slice(0, 5).toLowerCase());
    expect(hit.map((x) => x.id)).toContain(one.id);
    expect(dealPort().search(host, "zzzz-no-such-deal")).toEqual([]);
    expect(dealPort().label(host, "nope")).toBeNull();
    expect(dealPort().href(one.id)).toBe(`#/crm/opportunities/${one.id}`);
    expect(linkText(host, "deal", one.id, "old text")).toBe(one.label);
    expect(linkText(host, "deal", "gone", "old text")).toBe("old text");
  });
  it("is off again after uninstall", () => {
    adapter.install();
    adapter.uninstall();
    off(dealPort, NO_DEALS);
  });
});

