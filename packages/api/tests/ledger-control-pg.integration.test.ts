import { afterAll, afterEach, describe, expect, it } from "vitest";
import { postSystemJournal } from "../src/ledger/entry";
import { closePeriod } from "../src/ledger/periods";
import { openControlWorld } from "./helpers/control-world";
import { simple } from "./helpers/journal-world";
import { controlCases } from "./helpers/control-cases";
import { matrixCases } from "./helpers/matrix-cases";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";

/** Controls and the lock matrix on real PostgreSQL as the app role. */
describe.skipIf(!ADMIN_URL)("finance controls on real PostgreSQL", () => {
  afterAll(closeAll);
  afterEach(closeAll);
  describe("grants, log, periods, exceptions", () => {
    controlCases(() => freshPgPair(2));
  });
  describe("the lock matrix", () => {
    matrixCases(() => freshPgPair(2));
  });
  describe("a close and a post on one entity", () => {
    it("a post waits for a close in flight, then lands in the next month",
      async () => {
        const w = await openControlWorld(() => freshPgPair(4));
        const svc = await w.person("worker", "hr", "service");
        const fin = await w.person("fin");
        await w.give(fin, "close-period");
        const body = simple(w.entityId);
        let release: () => void = () => undefined;
        const gate = new Promise<void>((r) => { release = r; });
        let closeDone = false;
        const closing = fin.as(async (tx, p, s) => {
          await closePeriod(tx, p, s, "2026-03", "soft-closed");
          closeDone = true;
          await gate;
        }, { mfa: true });
        while (!closeDone) await new Promise((r) => setTimeout(r, 20));
        let postDone = false;
        const posting = svc.as((tx, p, s) => postSystemJournal(tx, p, s,
          { ...body, entryDate: "2026-03-15" })).then((j) => {
          postDone = true;
          return j;
        });
        await new Promise((r) => setTimeout(r, 400));
        expect(postDone).toBe(false);
        release();
        await closing;
        const j = await posting;
        expect(j.postingDate).toBe("2026-04-01");
      });
  });
});
