import { routeById } from "@payroll/contract";
import type { App } from "../../http/context";
import type { SeedClock } from "./deps";

export interface CallOpts {
  params?: Record<string, string>;
  body?: unknown;
  query?: string;
  headers?: Record<string, string>;
  /** Statuses that are not a failure (default: any 2xx). */
  allow?: number[];
}

// The API answers JSON; its shape is checked by the API itself.
export type Json = any;

export interface Reply { status: number; body: Json }

/** Calls a contract route by id through the in-process app. */
export interface DemoClient {
  call(id: string, token: string | null, company: string | null,
    o?: CallOpts): Promise<Json>;
  reply(id: string, token: string | null, company: string | null,
    o?: CallOpts): Promise<Reply>;
  calls: number;
}

function pathOf(id: string, params: Record<string, string>): string {
  let path = routeById(id).path;
  for (const [k, v] of Object.entries(params)) {
    path = path.replace(`{${k}}`, encodeURIComponent(v));
  }
  return path;
}

/**
 * Every call goes through the real app: validation, roles, MFA,
 * sealed fields, RLS and the audit log. The clock moves one second per
 * call so audit times are in order. A refused call throws with the
 * route id and the API's answer.
 */
export function demoClient(app: App, clock: SeedClock): DemoClient {
  const c: DemoClient = {
    calls: 0,
    async reply(id, token, company, o = {}) {
      const h: Record<string, string> = { ...o.headers };
      if (token !== null) h.authorization = `Bearer ${token}`;
      if (company !== null) h["x-company-id"] = company;
      if (o.body !== undefined) h["content-type"] = "application/json";
      const init: RequestInit = { method: routeById(id).method,
        headers: h };
      if (o.body !== undefined) init.body = JSON.stringify(o.body);
      clock.set(new Date(clock.now.getTime() + 1000).toISOString());
      c.calls += 1;
      const r = await app.request(pathOf(id, o.params ?? {}) +
        (o.query ?? ""), init);
      const text = await r.text();
      let body: Json = text;
      try {
        body = text === "" ? null : JSON.parse(text);
      } catch {
        body = text;
      }
      return { status: r.status, body };
    },
    async call(id, token, company, o = {}) {
      const r = await c.reply(id, token, company, o);
      const ok = o.allow?.includes(r.status) ?? r.status < 300;
      if (!ok) {
        throw new Error(`demo seed: ${id} answered ${r.status}: ` +
          JSON.stringify(r.body).slice(0, 600));
      }
      return r.body;
    },
  };
  return c;
}
