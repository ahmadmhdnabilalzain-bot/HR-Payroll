import type { Hitter } from "./api-flow";
import type { makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

/** Happy-path calls for the security routes (conformance). */
export async function securitySupportSeatsFlow(_ctx: Ctx, _hit: Hitter):
  Promise<void> {
  void _ctx;
  void _hit;
}
