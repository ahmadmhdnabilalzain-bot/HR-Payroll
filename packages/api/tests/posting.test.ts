import { describe } from "vitest";
import { postingCases } from "./helpers/posting-cases";
import { createTestDb } from "./helpers/test-db";

describe("posting rules and the pay stream (pglite)", () => {
  postingCases(async () => {
    const db = await createTestDb();
    return { db, admin: db };
  });
});
