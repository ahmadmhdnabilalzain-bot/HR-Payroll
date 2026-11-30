import { describe, expect, it } from "vitest";
import { BUILT_IN_FALLBACK, chainProblem, nextRoleKey, readFallbackChain } from "./fallback-chain";

describe("configurable fallback approver chain (gap AD-9)", () => {
  it("uses the built-in chain when the company has none", () => {
    expect(nextRoleKey(null, "accountant")).toBe("finance-manager");
    expect(nextRoleKey(null, "finance-manager")).toBe("general-manager");
    expect(nextRoleKey(null, "general-manager")).toBe("admin");
    expect(nextRoleKey(null, "admin")).toBeNull();
  });

  it("follows the company's own chain where it names a role, and the built-in one elsewhere", () => {
    const chain = { "finance-manager": "cfo", cfo: "general-manager" };
    expect(nextRoleKey(chain, "finance-manager")).toBe("cfo");
    expect(nextRoleKey(chain, "cfo")).toBe("general-manager");
    expect(nextRoleKey(chain, "sales-executive")).toBe(BUILT_IN_FALLBACK["sales-executive"]);
  });

  it("lets a company stop the chain at a role with an empty entry", () => {
    expect(nextRoleKey({ "general-manager": "" }, "general-manager")).toBeNull();
  });

  it("refuses a chain that loops or names a role that does not exist", () => {
    const roles = ["accountant", "finance-manager", "general-manager", "admin", "cfo"];
    expect(chainProblem({ "finance-manager": "cfo", cfo: "finance-manager" }, roles)).toMatch(/loop/);
    expect(chainProblem({ "finance-manager": "treasurer" }, roles)).toMatch(/treasurer/);
    expect(chainProblem({ "finance-manager": "finance-manager" }, roles)).toMatch(/loop/);
    expect(chainProblem({ "finance-manager": "cfo", cfo: "general-manager" }, roles)).toBeNull();
  });

  it("reads only text-to-text entries from what is stored", () => {
    expect(readFallbackChain({ a: "b", c: 3, d: null })).toEqual({ a: "b" });
    expect(readFallbackChain("nonsense")).toBeNull();
    expect(readFallbackChain(null)).toBeNull();
  });
});
