import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { inboxNotices } from "../../src/home/inbox/model";

const d = buildDemoData();
const at = (role: DemoState["role"]): DemoState => ({ ...INITIAL, role });

describe("walkfix 8 C: a notice title opens the notice", () => {
  it("every notice's title links to its own page, for every role", () => {
    for (const role of ["employee", "hr", "gm"] as const) {
      for (const n of inboxNotices(d, at(role))) {
        expect(n.href, `${role} ${n.id}`)
          .toBe(`#/home/notices/${n.id}`);
      }
    }
  });

  it("the October salary date notice names my payslips as its own link",
    () => {
      const n = inboxNotices(d, at("employee")).find((x) =>
        x.title === "October salary date and cut-off");
      expect(n).toBeDefined();
      expect(n!.href).toBe(`#/home/notices/${n!.id}`);
      expect(n!.related).toEqual({ href: "#/me/payslips",
        label: "inbox.openPayslips" });
    });

  it("a notice with no related page has no related link", () => {
    const fire = inboxNotices(d, at("hr")).find((x) =>
      x.title === "Fire drill at the head office");
    expect(fire).toBeDefined();
    expect(fire!.related).toBeNull();
  });

  it("each related link carries a named label, not a bare URL", () => {
    for (const n of inboxNotices(d, at("hr"))) {
      if (n.related === null) continue;
      expect(n.related.label).toMatch(/^inbox\.open/);
      expect(n.related.href).toMatch(/^#\//);
    }
  });
});
