import { describe, expect, it, vi } from "vitest";
import { handleRequest } from "../../../workers/contact-sender/src/handler";
import { runSweep } from "../../../workers/contact-sender/src/scheduled";
import type { Env, OutgoingEmail } from "../../../workers/contact-sender/src/types";
import { composeAlert } from "../../../workers/contact-sender/src/compose";
import { BACKOFF_MAX_MS, MIN_AGE_MS, STALE_MS, enqueue, type KvLike } from "../../../src/lib/outbox";

const T0 = 1_800_000_000_000;
const held = { name: "Sara", email: "sara@example.ae", message: "Hello", subject: "demo", consent: true, lang: "en" };

interface Lists {
  count: number;
  /** A list with this prefix throws. */
  failPrefix: string | null;
}

function memoryKv(): KvLike & { size(): number; dead(): string[]; puts: Map<string, number>; lists: Lists } {
  const store = new Map<string, string>();
  const puts = new Map<string, number>();
  const lists: Lists = { count: 0, failPrefix: null };
  return {
    puts,
    lists,
    size: () => [...store.keys()].filter((k) => k.startsWith("msg:")).length,
    dead: () => [...store.keys()].filter((k) => k.startsWith("dead:")),
    get: async (k) => store.get(k) ?? null,
    put: async (k, v) => {
      puts.set(k, (puts.get(k) ?? 0) + 1);
      store.set(k, v);
    },
    delete: async (k) => void store.delete(k),
    list: async ({ prefix, limit }) => {
      lists.count += 1;
      if (lists.failPrefix === prefix) throw new Error("kv list");
      const names = [...store.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit);
      return { keys: names.map((name) => ({ name })) };
    },
  };
}

type Send = (m: OutgoingEmail) => Promise<{ messageId: string }>;

function setup(send: Send = async () => ({ messageId: "m" })) {
  const spy = vi.fn<Send>(send);
  const kv = memoryKv();
  const limit = vi.fn(async () => ({ success: true }));
  const env = { EMAIL: { send: spy }, CONTACT_TO: "inbox@example.test", OUTBOX: kv, RATE_LIMIT: { limit } } as Env;
  return { env, spy, kv, limit };
}

const call = (path: string, headers: Record<string, string> = {}, body: unknown = held) =>
  new Request(`https://contact-sender.internal${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

describe("sender: rate check and admitted sends", () => {
  it("/admit counts the visitor and sends nothing", async () => {
    const { env, spy, limit } = setup();
    const res = await handleRequest(call("/admit", { "x-visitor-ip": "1.2.3.4" }), env);
    expect(res.status).toBe(200);
    expect(limit).toHaveBeenCalledTimes(1);
    expect(spy).not.toHaveBeenCalled();
  });

  it("/admit answers 429 when the limiter refuses", async () => {
    const { env, limit } = setup();
    limit.mockResolvedValueOnce({ success: false });
    expect((await handleRequest(call("/admit"), env)).status).toBe(429);
  });

  it("a send marked admitted does not count the visitor again", async () => {
    const { env, spy, limit } = setup();
    const res = await handleRequest(call("/", { "x-admitted": "1", "x-visitor-ip": "1.2.3.4" }), env);
    expect(res.status).toBe(200);
    expect(limit).not.toHaveBeenCalled();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("a send without the mark is still counted", async () => {
    const { env, limit } = setup();
    await handleRequest(call("/"), env);
    expect(limit).toHaveBeenCalledTimes(1);
  });
});

describe("sender: cron sweep", () => {
  it("sends a held message once, to the verified recipient, and deletes it", async () => {
    const { env, spy, kv } = setup();
    await enqueue(kv, held, T0);
    const result = await runSweep(env, T0 + MIN_AGE_MS + 1);
    expect(result).toMatchObject({ tried: 1, sent: 1, failed: 0 });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.lastCall?.[0]).toMatchObject({ to: "inbox@example.test", replyTo: "sara@example.ae" });
    expect(kv.size()).toBe(0);
    await runSweep(env, T0 + 10 * MIN_AGE_MS);
    expect(spy).toHaveBeenCalledTimes(1); // nothing sent twice
  });

  it("does not send what the Function already delivered and deleted", async () => {
    const { env, spy, kv } = setup();
    const id = await enqueue(kv, held, T0);
    await kv.delete(id);
    await runSweep(env, T0 + MIN_AGE_MS + 1);
    expect(spy).not.toHaveBeenCalled();
  });

  it("keeps the message when the mail service refuses, for the next run", async () => {
    const { env, kv } = setup(async () => {
      throw Object.assign(new Error("no"), { code: "E_SEND" });
    });
    await enqueue(kv, held, T0);
    expect((await runSweep(env, T0 + MIN_AGE_MS + 1)).failed).toBe(1);
    expect(kv.size()).toBe(1);
  });

  it("without a configured recipient it sends nothing and keeps the message", async () => {
    const { env, spy, kv } = setup();
    delete env.CONTACT_TO;
    await enqueue(kv, held, T0);
    expect((await runSweep(env, T0 + MIN_AGE_MS + 1)).failed).toBe(1);
    expect(spy).not.toHaveBeenCalled();
    expect(kv.size()).toBe(1);
  });

  it("does nothing without the KV binding", async () => {
    const { env } = setup();
    delete env.OUTBOX;
    expect(await runSweep(env, T0)).toMatchObject({ tried: 0, sent: 0, failed: 0 });
  });

  it("carries the time the visitor wrote (from the key), not the cron time", async () => {
    const { env, spy, kv } = setup();
    await enqueue(kv, held, T0);
    const cronTime = T0 + 7 * MIN_AGE_MS + 123;
    await runSweep(env, cronTime);
    const mail = spy.mock.lastCall?.[0];
    expect(mail?.text).toContain(`Received (UTC): ${new Date(T0).toISOString()}`);
    expect(mail?.html).toContain(new Date(T0).toISOString());
    expect(mail?.text).not.toContain(new Date(cronTime).toISOString());
  });
});

const DASHBOARD_LINE =
  "Read them in the Cloudflare dashboard: Workers & Pages, KV, the OUTBOX namespace, keys starting dead:";
const isAlert = (m: OutgoingEmail) => m.subject.startsWith("MubinFlow:");
const refusesVisitorMail: Send = async (m) => {
  if (!isAlert(m)) throw Object.assign(new Error("no"), { code: "E_SEND" });
  return { messageId: "m" };
};

/** Runs the cron `times` times, each past the previous claim, from the first old moment. */
async function cron(env: Env, times: number, from = T0 + MIN_AGE_MS + 1): Promise<number> {
  let now = from;
  for (let i = 0; i < times; i++) {
    await runSweep(env, now);
    now += BACKOFF_MAX_MS + 1; // past any retry wait
  }
  return now;
}

describe("sender: alert after 10 failed attempts", () => {
  it("sends one alert with the count and the time, and no visitor details", async () => {
    const { env, spy, kv } = setup(refusesVisitorMail);
    await enqueue(kv, held, T0);
    await cron(env, 13);
    const alerts = spy.mock.calls.map((c) => c[0]).filter((m) => m.subject.includes("could not be delivered"));
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ to: "inbox@example.test" });
    expect(alerts[0]?.text).toMatch(/\b1\b/);
    expect(alerts[0]?.text).toMatch(/\d{4}-\d{2}-\d{2}T/);
    const everything = JSON.stringify(alerts[0]);
    for (const secret of ["Sara", "sara@example.ae", "Hello"]) expect(everything).not.toContain(secret);
  });

  it("names the held entries and says where to read them", async () => {
    const { env, spy, kv } = setup(refusesVisitorMail);
    await enqueue(kv, held, T0);
    await cron(env, 12);
    const alert = spy.mock.calls.map((c) => c[0]).find((m) => m.subject.includes("could not be delivered"));
    const [deadId] = kv.dead();
    expect(alert?.text).toContain(deadId);
    expect(alert?.text).toContain(new Date(T0).toISOString());
    expect(alert?.text).toContain(DASHBOARD_LINE);
    expect(alert?.html).toContain(deadId);
  });

  it("stops sending that message after the 10th attempt and moves it to dead:", async () => {
    const { env, spy, kv } = setup(refusesVisitorMail);
    await enqueue(kv, held, T0);
    await cron(env, 14);
    const tries = spy.mock.calls.map((c) => c[0]).filter((m) => !isAlert(m));
    expect(tries).toHaveLength(10);
    expect(kv.size()).toBe(0); // msg: holds only what is still being tried
    expect(kv.dead()).toHaveLength(1);
  });

  it("tries the alert again on the next run when it could not be sent", async () => {
    let alertsWork = false;
    let delivered = 0;
    const { env, kv } = setup(async (m) => {
      if (!isAlert(m)) throw new Error("no");
      if (!alertsWork) throw new Error("mail down");
      if (m.subject.includes("could not be delivered")) delivered++;
      return { messageId: "m" };
    });
    await enqueue(kv, held, T0);
    const now = await cron(env, 11);
    expect(delivered).toBe(0);
    alertsWork = true;
    await runSweep(env, now);
    await runSweep(env, now + BACKOFF_MAX_MS + 1);
    expect(delivered).toBe(1);
  });
});

describe("sender: alert when the oldest held message is older than 15 minutes", () => {
  const staleAlerts = (spy: ReturnType<typeof setup>["spy"]) =>
    spy.mock.calls.map((c) => c[0]).filter((m) => m.subject.includes("waiting to be sent"));

  it("alerts once, then stays quiet while the same message is still stuck", async () => {
    const { env, spy, kv } = setup(refusesVisitorMail);
    await enqueue(kv, held, T0);
    await runSweep(env, T0 + MIN_AGE_MS + 1);
    expect(staleAlerts(spy)).toHaveLength(0); // 2 minutes old: not stale yet
    await runSweep(env, T0 + STALE_MS + 60_000);
    expect(staleAlerts(spy)).toHaveLength(1);
    await runSweep(env, T0 + STALE_MS + 6 * 60_000);
    expect(staleAlerts(spy)).toHaveLength(1);
    expect(JSON.stringify(staleAlerts(spy)[0])).not.toContain("sara@example.ae");
  });

  it("does not alert when messages drain", async () => {
    const { env, spy, kv } = setup();
    await enqueue(kv, held, T0);
    await runSweep(env, T0 + STALE_MS + 60_000);
    expect(staleAlerts(spy)).toHaveLength(0);
  });
});

describe("sender: health record", () => {
  const readHealth = async (kv: KvLike) => JSON.parse((await kv.get("health")) ?? "null");

  it("records the time of the last successful cron send and the count held", async () => {
    const { env, kv } = setup();
    await enqueue(kv, held, T0);
    const now = T0 + MIN_AGE_MS + 1;
    await runSweep(env, now);
    expect(await readHealth(kv)).toMatchObject({ lastSentAt: now, held: 0 });
  });

  it("records messages that stay held", async () => {
    const { env, kv } = setup(refusesVisitorMail);
    await enqueue(kv, held, T0);
    await runSweep(env, T0 + MIN_AGE_MS + 1);
    expect(await readHealth(kv)).toMatchObject({ held: 1 });
  });

  it("writes nothing on a quiet day: an empty outbox causes no KV write", async () => {
    const { env, kv } = setup();
    await cron(env, 5);
    expect([...kv.puts.values()].reduce((a, b) => a + b, 0)).toBe(0);
  });

  it("writes the health record only when it changed", async () => {
    const { env, kv } = setup(refusesVisitorMail);
    await enqueue(kv, held, T0);
    await cron(env, 4);
    expect(kv.puts.get("health")).toBeLessThanOrEqual(2);
  });
});

describe("composeAlert: undelivered", () => {
  const ids = Array.from({ length: 25 }, (_, i) => `dead:${String(T0 + i).padStart(15, "0")}-id${i}`);

  it("lists at most 20 ids, each with its written time, and says how many more", () => {
    const mail = composeAlert("undelivered", "inbox@example.test", ids.length, new Date(T0), 0, ids);
    expect(mail.text).toContain(ids[0]);
    expect(mail.text).toContain(ids[19]);
    expect(mail.text).not.toContain(ids[20]);
    expect(mail.text).toContain("and 5 more");
    expect(mail.text).toContain(new Date(T0 + 19).toISOString());
    expect(mail.text).toContain(DASHBOARD_LINE);
  });

  it("carries nothing from a visitor's message", () => {
    const mail = composeAlert("undelivered", "inbox@example.test", 1, new Date(T0), 0, [ids[0] ?? ""]);
    for (const secret of ["Sara", "sara@example.ae", "Hello"]) expect(JSON.stringify(mail)).not.toContain(secret);
  });

  it("the waiting alert does not carry ids or the dashboard line", () => {
    const mail = composeAlert("waiting", "inbox@example.test", 2, new Date(T0), 20);
    expect(mail.text).not.toContain(DASHBOARD_LINE);
    expect(mail.text).not.toMatch(/dead:\d/);
  });
});

describe("sender: a message given up on is always alerted", () => {
  const undelivered = (spy: ReturnType<typeof setup>["spy"]) =>
    spy.mock.calls.map((c) => c[0]).filter((m) => m.subject.includes("could not be delivered"));

  it("keeps the alert pending when the dead listing fails, and sends it later", async () => {
    const { env, spy, kv } = setup(refusesVisitorMail);
    await enqueue(kv, held, T0);
    const tenthRun = await cron(env, 9);
    kv.lists.failPrefix = "dead:";
    await runSweep(env, tenthRun); // the 10th try: buried, but the alert cannot be listed
    expect(undelivered(spy)).toHaveLength(0);
    const health = JSON.parse((await kv.get("health")) ?? "null");
    expect(health.deadPending).toBe(1);
    kv.lists.failPrefix = "msg:"; // now the sweep's own list fails: still alerted
    await runSweep(env, tenthRun + BACKOFF_MAX_MS + 1);
    expect(undelivered(spy)).toHaveLength(1);
    expect(JSON.parse((await kv.get("health")) ?? "null").deadPending).toBe(0);
  });

  it("a run with no messages makes one list call, not two", async () => {
    const { env, kv } = setup();
    await runSweep(env, T0);
    expect(kv.lists.count).toBe(1);
  });

  it("with a message held, a run still makes one list call", async () => {
    const { env, kv } = setup(refusesVisitorMail);
    await enqueue(kv, held, T0);
    await runSweep(env, T0 + MIN_AGE_MS + 1);
    expect(kv.lists.count).toBe(1);
  });
});

describe("sender: alert wording under back-off", () => {
  it("the waiting alert does not promise a retry every 5 minutes", () => {
    const mail = composeAlert("waiting", "inbox@example.test", 1, new Date(T0), 20);
    expect(mail.text).not.toMatch(/every 5 minutes/);
    expect(mail.text).toContain("Tries continue with growing gaps for about two days");
    expect(mail.text).toContain("moved to dead: and you are told");
  });
});
