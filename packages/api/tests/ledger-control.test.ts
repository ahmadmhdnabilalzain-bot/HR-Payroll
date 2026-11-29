import { afterEach, describe } from "vitest";
import { controlCases } from "./helpers/control-cases";
import { matrixCases } from "./helpers/matrix-cases";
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

describe("finance controls (pglite)", () => {
  controlCases(open);
});

describe("the lock matrix (pglite)", () => {
  matrixCases(open);
});
