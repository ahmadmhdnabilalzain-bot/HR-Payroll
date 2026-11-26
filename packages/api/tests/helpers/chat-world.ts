import { importWorld, type Ctx } from "./import-world";
import type { Seeded, SeedUser } from "./seed";
import { call, type Res } from "./test-app";

export type { Ctx };

/** A seeded company (owner, hr, manager, employee users). */
export async function chatWorld(name: string, opts: Parameters<
  typeof importWorld>[1] = undefined) {
  return importWorld(name, opts);
}

export function chat(ctx: Ctx, s: Seeded, who: SeedUser, method: string,
  path: string, body?: unknown): Promise<Res> {
  return call(ctx.app, who.token, s.companyId, method, `/v1/chat${path}`,
    body);
}

let n = 0;
/** Posts a message; throws unless 201. */
export async function post(ctx: Ctx, s: Seeded, who: SeedUser,
  channelId: string, body: string, extra: object = {}) {
  const r = await chat(ctx, s, who, "POST", `/channels/${channelId}/messages`,
    { body, clientId: `c${n++}`, ...extra });
  if (r.status !== 201) throw new Error(`post ${r.status} ${r.text}`);
  return r.body;
}

export async function channel(ctx: Ctx, s: Seeded, who: SeedUser,
  name: string, kind = "public", memberUserIds: string[] = []) {
  const r = await chat(ctx, s, who, "POST", "/channels", { kind, name,
    memberUserIds });
  if (r.status !== 201) throw new Error(`channel ${r.status} ${r.text}`);
  return r.body.id as string;
}
