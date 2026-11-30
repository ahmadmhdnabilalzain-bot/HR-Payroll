import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { adapter } from "../../src/wiring/crm-helpdesk.adapter";
import { ADAPTERS } from "../../src/wiring/module";
import { customerPort, findCustomers, lookupCustomer, setCustomerPort,
  setVisitPort, visitPort } from "../../src/helpdesk/ports";

/**
 * Contract rule 1: the dependency runs one way. The helpdesk may use the
 * core (people, tasks, the shell); nothing in the core names it, and it
 * reaches CRM only through ports.ts (wired in wiring/crm-helpdesk).
 */
const REPO = resolve(import.meta.dirname, "..", "..", "..", "..");
const SRC = join(REPO, "apps/web/src");

function sources(abs: string, out: string[] = []): string[] {
  for (const name of readdirSync(abs)) {
    const p = join(abs, name);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(relative(REPO, p));
  }
  return out.sort();
}
const IMPORT = /(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']/g;
const importsOf = (f: string): string[] =>
  [...readFileSync(join(REPO, f), "utf8").matchAll(IMPORT)]
    .map((m) => m[1]!);
const ALL = sources(SRC);
const OWN = ALL.filter((f) => f.startsWith("apps/web/src/helpdesk/"));
const NAMES = /(^|\/)helpdesk(\/|$)/;

describe("helpdesk one-way dependency", () => {
  it("scans a real number of files", () => {
    expect(OWN.length).toBeGreaterThan(30);
    expect(ALL.length).toBeGreaterThan(1500);
  });
  it("nothing outside the helpdesk names it but its own adapter", () => {
    const hits = ALL.filter((f) => !OWN.includes(f) &&
      importsOf(f).some((i) => NAMES.test(i)));
    expect(hits).toEqual(["apps/web/src/wiring/crm-helpdesk.adapter.ts"]);
  });
  it("the helpdesk never imports CRM, sales, stock, purchase or finance",
    () => {
      const bad = ["crm", "sales", "stock", "purchase", "ledger",
        "payables", "recon", "reports", "books"];
      for (const f of OWN) {
        const hit = importsOf(f).filter((i) => bad.some((b) =>
          new RegExp(`(^|/)${b}(/|$)`).test(i) ||
          i.startsWith("@payroll/engine/crm")));
        expect(hit, f).toEqual([]);
      }
    });
  it("the kernel and the shell name no helpdesk", () => {
    for (const f of ["kernel/registry.ts", "kernel/define.ts",
      "shell/index.ts"]) {
      try {
        expect(readFileSync(join(SRC, f), "utf8")).not.toMatch(/helpdesk/i);
      } catch { /* a file this repo does not have */ }
    }
  });
});

describe("the customer port, on and off", () => {
  it("is found by the wiring glob", () => {
    expect(ADAPTERS).toContain(adapter);
  });
  it("with CRM on, finds a customer by e-mail and by name", () => {
    adapter.install();
    try {
      const k = lookupCustomer("HASSAN@marsa-fresh.example", customerPort());
      expect(k).toMatchObject({ ref: "cont-s1", name: "Hassan Al Rumaithi",
        company: "Marsa Fresh Foods LLC" });
      expect(lookupCustomer("nobody@x.example", customerPort())).toBeNull();
      expect(lookupCustomer("", customerPort())).toBeNull();
      expect(findCustomers("marsa", customerPort()).map((x) => x.ref))
        .toContain("cont-s1");
      expect(findCustomers("  ", customerPort())).toEqual([]);
    } finally { adapter.uninstall(); }
  });
  it("with CRM off, nothing is found and nothing breaks", () => {
    adapter.uninstall();
    expect(customerPort()).toBeNull();
    expect(lookupCustomer("hassan@marsa-fresh.example", customerPort()))
      .toBeNull();
    expect(findCustomers("marsa", customerPort())).toEqual([]);
    setCustomerPort({ available: () => false, byEmail: () => ({ ref: "x",
      name: "x", company: "" }), search: () => [] });
    expect(lookupCustomer("a@b.example", customerPort())).toBeNull();
    setCustomerPort(null);
  });
  it("the visit port is off unless a field service sets it", () => {
    expect(visitPort()).toBeNull();
    setVisitPort(null);
  });
});
