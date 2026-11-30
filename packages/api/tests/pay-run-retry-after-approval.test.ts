import { beforeAll, describe, expect, it } from "vitest";
import {
  addOwner,
  march,
  postRun,
  seedCompany,
  type SeedUser,
  type Seeded,
} from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

describe("pay-run idempotency: a retry after the run was signed off", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let owner2: SeedUser;
  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "idem-late");
    owner2 = await addOwner(ctx, s);
  });

  it("a lost response retried later returns the same run, 200", async () => {
    const first = await postRun(ctx, s.hr, s, "late-1", march);
    expect(first.status).toBe(201);
    const ok = await call(ctx.app, owner2.token, s.companyId, "POST",
      `/v1/pay-runs/${first.body.id}/approve`);
    expect(ok.body.status).toBe("approved");
    const retry = await postRun(ctx, s.hr, s, "late-1", march);
    expect(retry.status).toBe(200);
    expect(retry.body.id).toBe(first.body.id);
    expect(retry.body.status).toBe("approved");
    const second = await postRun(ctx, s.hr, s, "late-2", march);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe("RUN_EXISTS_FOR_PERIOD");
  });
});
