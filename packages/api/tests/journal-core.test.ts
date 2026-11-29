import { afterEach, describe } from "vitest";
import { journalCoreCases } from "./helpers/journal-cases";
import { createTestDb } from "./helpers/test-db";

const made: { close: () => Promise<void> }[] = [];
const open = async () => {
  const db = await createTestDb();
  made.push(db);
  return { db, admin: db };
};

// Each test clones a WASM database; free it so a long file stays small.
afterEach(async () => {
  for (const d of made.splice(0)) await d.close();
});

describe("the journal core (pglite)", () => {
  journalCoreCases(open);
});
