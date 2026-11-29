import { describe } from "vitest";
import { controlCases } from "./helpers/control-cases";
import { matrixCases } from "./helpers/matrix-cases";
import { createTestDb } from "./helpers/test-db";

const open = async () => {
  const db = await createTestDb();
  return { db, admin: db };
};

describe("finance controls (pglite)", () => {
  controlCases(open);
});

describe("the lock matrix (pglite)", () => {
  matrixCases(open);
});
