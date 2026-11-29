import { describe } from "vitest";
import { ledgerModuleCases, ledgerRlsCases } from "./helpers/ledger-cases";
import { createTestDb } from "./helpers/test-db";

const open = async () => {
  const db = await createTestDb();
  return { db, admin: db };
};

describe("finance kernel: row-level security (pglite)", () => {
  ledgerRlsCases(open);
});

describe("finance kernel: the module hook (pglite)", () => {
  ledgerModuleCases(open);
});
