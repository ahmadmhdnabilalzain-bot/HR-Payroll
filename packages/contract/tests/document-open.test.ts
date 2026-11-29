import { describe, expect, it } from "vitest";
import {
  DOCUMENT_ROUTES,
  DocumentOpenGrant,
  OPEN_URL_TTL_SECONDS,
  ROUTES,
} from "../src/index";

const ID = "00000000-0000-4000-8000-000000000701";
const grant = {
  documentId: ID, versionId: ID, url: "https://files.example/s?sig=x",
  expiresAt: "2026-10-27T09:01:00.000Z", mime: "image/png",
  name: "passport.png", size: 1200,
  sha256: "a".repeat(64),
  allow: { download: true, original: false, showNumber: false,
    replace: false },
};

describe("DocumentOpenGrant (the open-document seam)", () => {
  it("accepts a grant for a stored file type", () => {
    expect(DocumentOpenGrant.safeParse(grant).success).toBe(true);
  });
  it("refuses a type the files service does not store", () => {
    expect(DocumentOpenGrant.safeParse({ ...grant,
      mime: "text/html" }).success).toBe(false);
  });
  it("needs the role's allowances, so a viewer cannot assume them", () => {
    const { allow: _a, ...rest } = grant;
    expect(DocumentOpenGrant.safeParse(rest).success).toBe(false);
  });
  it("the address lapses within a minute", () => {
    expect(OPEN_URL_TTL_SECONDS).toBeLessThanOrEqual(60);
  });
  it("adds no route: the route list and its count are unchanged", () => {
    expect(DOCUMENT_ROUTES.length).toBe(35);
    expect(ROUTES.some((r) => r.path.endsWith("/open"))).toBe(false);
  });
});
