import { beforeEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL } from "../../src/demo/state";
import {
  documentsPort, linkText, portFor, purchasePort, suppliersPort,
  NO_DOCUMENTS, NO_PURCHASE, NO_SUPPLIERS, type PortHost,
  type RecordPort,
} from "../../src/contracts/ports";
import { adapter as docs } from "../../src/wiring/contracts-docs.adapter";
import { adapter as purchase }
  from "../../src/wiring/contracts-purchase.adapter";
import { adapter as suppliers }
  from "../../src/wiring/contracts-suppliers.adapter";
import { ADAPTERS } from "../../src/wiring/module";

const host: PortHost = { d: buildDemoData(), s: INITIAL };
/** A store with no orders (the demo now seeds some into INITIAL). */
const noOrders: PortHost = { d: host.d, s: { ...INITIAL, purchase: {
  ...INITIAL.purchase, orders: [] } } };
const withOrder: PortHost = { d: host.d, s: { ...INITIAL, purchase: {
  ...INITIAL.purchase, orders: [{ id: "po-1", number: "PO-0001" } as never,
    { id: "po-2", number: "PO-0002" } as never] } } };

/** The registry installs every adapter when it builds (everything is
 * ON in the master), so each test starts from "other modules off". */
beforeEach(() => {
  for (const a of ADAPTERS) a.uninstall();
});

const off = (p: () => RecordPort, none: RecordPort): void => {
  expect(p()).toBe(none);
  expect(p().present).toBe(false);
  expect(p().search(host, "")).toEqual([]);
  expect(p().label(host, "anything")).toBeNull();
  expect(p().href("anything")).toBeNull();
};

describe("the fallbacks: every other module off", () => {
  it("no picker, no label, no link", () => {
    off(documentsPort, NO_DOCUMENTS);
    off(purchasePort, NO_PURCHASE);
    off(suppliersPort, NO_SUPPLIERS);
  });

  it("a link keeps and shows its written text", () => {
    expect(linkText(host, "deal", "", "Saffron Bay deal"))
      .toBe("Saffron Bay deal");
    expect(linkText(host, "supplier", "sup-s1", "Written name"))
      .toBe("Written name");
    expect(portFor("purchase")).toBe(NO_PURCHASE);
  });
});

describe("purchase port on", () => {
  it("finds orders by number", () => {
    purchase.install();
    expect(purchasePort().present).toBe(true);
    expect(purchasePort().search(noOrders, "")).toEqual([]);
    // The demo story starts with three seeded orders (PO-0001 to 3).
    expect(purchasePort().search(host, "").map((x) => x.label))
      .toEqual(["PO-0001", "PO-0002", "PO-0003"]);
    expect(purchasePort().search(withOrder, "0002"))
      .toEqual([{ id: "po-2", label: "PO-0002" }]);
    expect(purchasePort().label(withOrder, "po-1")).toBe("PO-0001");
    expect(purchasePort().label(withOrder, "po-9")).toBeNull();
    expect(purchasePort().href("po-1")).toBe("#/purchase/orders/po-1");
  });
  it("is off again after uninstall", () => {
    purchase.install();
    purchase.uninstall();
    off(purchasePort, NO_PURCHASE);
  });
});

describe("supplier port on", () => {
  it("finds suppliers of the master by name and holds no copy", () => {
    suppliers.install();
    expect(suppliersPort().present).toBe(true);
    const all = suppliersPort().search(host, "");
    expect(all.length).toBeGreaterThan(0);
    const one = all[0]!;
    expect(suppliersPort().label(host, one.id)).toBe(one.label);
    expect(Object.keys(one).sort()).toEqual(["id", "label"]);
    expect(suppliersPort().href(one.id))
      .toBe(`#/payables/suppliers/${one.id}`);
    expect(suppliersPort().search(host, "zzzz-no-such")).toEqual([]);
  });
  it("is off again after uninstall", () => {
    suppliers.install();
    suppliers.uninstall();
    off(suppliersPort, NO_SUPPLIERS);
  });
});

describe("documents port on", () => {
  it("offers only company-level papers, with a link that opens them", () => {
    docs.install();
    expect(documentsPort().present).toBe(true);
    const all = documentsPort().search(host, "");
    expect(all.length).toBeGreaterThan(0);
    const one = all[0]!;
    expect(documentsPort().label(host, one.id)).toBe(one.label);
    expect(documentsPort().href(one.id)).toBe(`#/doc/${one.id}`);
    expect(documentsPort().label(host, "bad")).toBeNull();
    expect(documentsPort().href("bad")).toBeNull();
    for (const x of all) expect(x.id).not.toMatch(/^(payslip|contract)\//);
  });
  it("a line manager's access rule applies to what is found", () => {
    docs.install();
    const mgr: PortHost = { d: host.d, s: { ...INITIAL, role: "manager" } };
    const hr = documentsPort().search(host, "").length;
    expect(documentsPort().search(mgr, "").length).toBeLessThanOrEqual(hr);
  });
  it("is off again after uninstall", () => {
    docs.install();
    docs.uninstall();
    off(documentsPort, NO_DOCUMENTS);
  });
});

describe("wiring", () => {
  it("the registry installs them: on by default in the master", () => {
    for (const a of ADAPTERS) a.install();
    expect(portFor("deal").present && documentsPort().present &&
      purchasePort().present && suppliersPort().present).toBe(true);
  });

  it("the four adapters are found by the wiring module's glob", () => {
    const ids = ADAPTERS.map((a) => a.id);
    for (const id of ["contracts-docs", "contracts-purchase",
      "contracts-suppliers"]) {
      expect(ids).toContain(id);
    }
    expect(ids.filter((x) => x.startsWith("contracts-"))).toHaveLength(4);
  });
});
