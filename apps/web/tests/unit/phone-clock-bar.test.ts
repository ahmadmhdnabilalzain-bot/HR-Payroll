import { describe, expect, it } from "vitest";
import { parseHash } from "../../src/demo/route";
import type { Role } from "../../src/demo/state";
import { isTextEntry, phoneClockShows } from "../../src/clock/phoneBar";

/** The rule for the phone's one-tap clock: where it may appear. */
const at = (hash: string, role: Role): boolean =>
  phoneClockShows(parseHash(hash), role);

describe("phone clock bar: where it appears", () => {
  it("shows on Home for the managers and HR, not the employee", () => {
    expect(at("#/home", "manager")).toBe(true);
    expect(at("#/", "hr")).toBe(true);
    expect(at("#/home", "gm")).toBe(true);
    expect(at("#/home", "employee")).toBe(false);
  });

  it("shows on the person's own Me time pages", () => {
    expect(at("#/me/attendance", "employee")).toBe(true);
    expect(at("#/me/timecard", "manager")).toBe(true);
  });

  it("stays off Me > Clock, where the full clock card is on screen", () => {
    expect(at("#/me/clock", "employee")).toBe(false);
  });

  it("never shows on another person's record", () => {
    expect(at("#/people/emp-017", "manager")).toBe(false);
    expect(at("#/people/emp-001/payslip", "hr")).toBe(false);
  });

  it("never shows on lists, forms, Setup or other Me pages", () => {
    expect(at("#/people", "hr")).toBe(false);
    expect(at("#/pay-run/review", "hr")).toBe(false);
    expect(at("#/setup/who-signs", "hr")).toBe(false);
    expect(at("#/me/leave", "employee")).toBe(false);
    expect(at("#/me", "employee")).toBe(false);
  });

  it("never shows on a page that does not exist", () => {
    expect(at("#/no-such-page", "hr")).toBe(false);
  });
});

describe("phone clock bar: typing steps it aside", () => {
  const field = (html: string): Element => {
    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.append(host);
    return host.firstElementChild as Element;
  };

  it("treats text inputs and text areas as text entry", () => {
    expect(isTextEntry(field('<input type="text">'))).toBe(true);
    expect(isTextEntry(field("<input>"))).toBe(true);
    expect(isTextEntry(field("<textarea></textarea>"))).toBe(true);
    expect(isTextEntry(field('<input type="search">'))).toBe(true);
  });

  it("does not treat buttons, toggles or nothing as text entry", () => {
    expect(isTextEntry(field('<input type="checkbox">'))).toBe(false);
    expect(isTextEntry(field('<input type="radio">'))).toBe(false);
    expect(isTextEntry(field('<button type="button"></button>'))).toBe(false);
    expect(isTextEntry(null)).toBe(false);
  });
});
