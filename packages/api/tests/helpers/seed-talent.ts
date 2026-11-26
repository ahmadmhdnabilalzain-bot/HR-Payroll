import type { App } from "../../src/http/context";
import type { Seeded, SeedUser } from "./seed";
import { call, type Clock } from "./test-app";

type Ctx = { app: App; clock: Clock };

/** What `seedTalent` made; later Plan 10 tasks add fields. */
export interface TalentSeeded {
  /** A five-level scale (1 to 5), the company's skill scale. */
  scaleId: string;
}

export async function must(p: Promise<{ status: number; text: string;
  body: any }>, want: number) {
  const r = await p;
  if (r.status !== want) throw new Error(`${r.status} ${r.text}`);
  return r.body;
}

export const FIVE_LEVELS = [
  { value: 1, label: "Needs improvement" },
  { value: 2, label: "Developing" },
  { value: 3, label: "Meets expectations" },
  { value: 4, label: "Exceeds expectations" },
  { value: 5, label: "Outstanding" },
];

/** A request helper bound to one company. */
export function talentHit(ctx: Ctx, s: Seeded) {
  return (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
}

/** Plan 10 fixtures on top of `seedCompany`. */
export async function seedTalent(ctx: Ctx, s: Seeded)
  : Promise<TalentSeeded> {
  const hit = talentHit(ctx, s);
  const scale = await must(hit(s.hr, "POST", "/v1/rating-scales",
    { name: "Five levels", levels: FIVE_LEVELS }), 201);
  return { scaleId: scale.id };
}
