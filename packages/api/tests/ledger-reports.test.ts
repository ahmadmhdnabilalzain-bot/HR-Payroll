import { afterEach, describe } from "vitest";
import { reportCases } from "./helpers/report-cases";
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

describe("finance reports (pglite)", () => {
  reportCases(open);
});
