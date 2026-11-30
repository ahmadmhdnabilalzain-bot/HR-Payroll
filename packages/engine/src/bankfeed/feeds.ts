import {
  FEED_IDS,
  FeedError,
  type BankFeed,
  type FeedDescription,
  type FeedLine,
  type FeedSetting,
  type FeedStatus,
  type PullResult,
} from "./types";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
/** A secret NAME: upper-case words and digits, never a value. */
const SECRET_NAME = /^[A-Z][A-Z0-9_]{2,63}$/;

/** A line must have a reference, ISO dates and a positive amount. */
export function checkLine(l: FeedLine): void {
  if (l.reference.trim() === "" || !ISO.test(l.date) ||
    !ISO.test(l.valueDate) || l.amount <= 0n) {
    throw new FeedError("BAD_LINE", "A feed line is not well formed");
  }
}

/** Reads a stored setting; refuses anything that could hold a secret. */
export function parseFeedSetting(x: unknown): FeedSetting {
  const o = (typeof x === "object" && x !== null ? x : {}) as
    Record<string, unknown>;
  const id = o["id"];
  if (!FEED_IDS.some((f) => f === id)) {
    throw new FeedError("BAD_SETTING", "Unknown feed");
  }
  const name = typeof o["name"] === "string" ? o["name"] : "";
  const ref = o["secretRef"];
  if (ref !== undefined && (typeof ref !== "string" ||
    !SECRET_NAME.test(ref))) {
    throw new FeedError("BAD_SETTING",
      "secretRef must be the NAME of a secret");
  }
  const allowed = new Set(["id", "name", "secretRef"]);
  if (Object.keys(o).some((k) => !allowed.has(k))) {
    throw new FeedError("BAD_SETTING", "Unknown field in a feed setting");
  }
  return { id: id as FeedSetting["id"], name,
    ...(typeof ref === "string" ? { secretRef: ref } : {}) };
}

const byDate = (a: FeedLine, b: FeedLine): number =>
  a.date < b.date ? -1 : a.date > b.date ? 1
    : a.reference < b.reference ? -1 : a.reference > b.reference ? 1 : 0;

/**
 * The demo feed. It hands back the fictional lines it was built with,
 * the ones dated on or after `since` (so a second read that starts at the
 * last date repeats that day, as a real feed's overlap would). No clock,
 * no randomness, no memory, no network: the same `since` always gets the
 * same answer. Nothing leaves the process.
 */
export function demoFeed(lines: readonly FeedLine[],
  s: Pick<FeedSetting, "name"> = { name: "" }): BankFeed {
  for (const l of lines) checkLine(l);
  const sorted = [...lines].sort(byDate);
  const description: FeedDescription = { id: "demo",
    name: s.name === "" ? "Demo feed" : s.name, simulated: true,
    labelKey: "feed.demo", helpKey: "help.demo" };
  return {
    describe: () => description,
    async pull(since): Promise<PullResult> {
      const out = sorted.filter((l) => since === null || l.date >= since);
      return { lines: out,
        through: out.length === 0 ? since : out[out.length - 1]!.date };
    },
    status: async (): Promise<FeedStatus> => ({ state: "connected",
      simulated: true }),
  };
}

/**
 * What a live link must provide, written when the bank is known. The
 * transport is built by whoever holds the secret NAMED in the setting,
 * resolved at call time; its value never appears in a type here.
 */
export interface FeedTransport {
  pull(since: string | null): Promise<readonly FeedLine[]>;
  ping?(): Promise<boolean>;
}

/** Without a transport the live feed exists on paper and refuses. */
export function liveFeed(s: FeedSetting,
  transport: FeedTransport | null = null): BankFeed {
  parseFeedSetting(s);
  const description: FeedDescription = { id: "live",
    name: s.name === "" ? "Live bank feed" : s.name, simulated: false,
    labelKey: "feed.live", helpKey: "help.live" };
  const need = (): FeedTransport => {
    if (transport === null) {
      throw new FeedError("NOT_CONNECTED",
        "No bank feed is connected for this company");
    }
    return transport;
  };
  return {
    describe: () => description,
    async pull(since): Promise<PullResult> {
      const got = [...await need().pull(since)];
      for (const l of got) checkLine(l);
      got.sort(byDate);
      return { lines: got,
        through: got.length === 0 ? since : got[got.length - 1]!.date };
    },
    async status(): Promise<FeedStatus> {
      if (transport === null) {
        return { state: "not-connected", simulated: false };
      }
      const up = transport.ping === undefined ? true
        : await transport.ping();
      return { state: up ? "connected" : "not-connected",
        simulated: false };
    },
  };
}

/**
 * Keeps a line once: a line whose reference is already known, or that
 * repeats inside this read, is a duplicate. Pure; the caller owns the
 * set of references seen.
 */
export function dedupe(seen: ReadonlySet<string>,
  lines: readonly FeedLine[]):
  { fresh: FeedLine[]; duplicates: FeedLine[] } {
  const known = new Set(seen);
  const fresh: FeedLine[] = [];
  const duplicates: FeedLine[] = [];
  for (const l of lines) {
    if (known.has(l.reference)) duplicates.push(l);
    else { known.add(l.reference); fresh.push(l); }
  }
  return { fresh, duplicates };
}
