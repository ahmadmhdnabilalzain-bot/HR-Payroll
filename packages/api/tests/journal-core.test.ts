import { describe } from "vitest";
import { journalCoreCases } from "./helpers/journal-cases";
import { createTestDb } from "./helpers/test-db";

const open = async () => {
  const db = await createTestDb();
  return { db, admin: db };
};

describe("the journal core (pglite)", () => {
  journalCoreCases(open);
});
