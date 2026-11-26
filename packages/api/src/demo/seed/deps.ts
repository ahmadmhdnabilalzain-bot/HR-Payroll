import { createHash } from "node:crypto";
import { nullReceiptReader } from "../../receipts/reader";
import { keyringFromKey } from "../../crypto/keyring";
import type { Db } from "../../db/db";
import { PRODUCTION_PASSWORD_COST, type AppDeps } from "../../deps";
import { notConfiguredAccess } from "../../ports/access";
import { notConnectedCalendar } from "../../ports/calendar";
import { notConfiguredDocuments } from "../../ports/documents";
import type { BlobStore } from "../../storage/blob";
import { demoChannelPorts } from "../ports";
import { demoPdfRenderer } from "../text-pdf";

/** The seeder's clock: set by each step, never read from the system. */
export interface SeedClock {
  now: Date;
  set(iso: string): void;
}

/**
 * DEMO ONLY: randomness from SHA-256 of a fixed label and a counter,
 * so a seed run is reproducible (same TOTP secrets, salts and keys).
 * Never used by a serving app: that uses node:crypto randomBytes.
 */
export function seededBytes(label: string): (n: number) => Uint8Array {
  let counter = 0;
  let pool = new Uint8Array(0);
  return (n: number) => {
    while (pool.length < n) {
      const h = createHash("sha256").update(`${label}:${counter++}`)
        .digest();
      const next = new Uint8Array(pool.length + h.length);
      next.set(pool);
      next.set(h, pool.length);
      pool = next;
    }
    const out = pool.slice(0, n);
    pool = pool.slice(n);
    return out;
  };
}

/** Demo ids: version-4 shaped, numbered, prefix d0 so they read as demo. */
export function demoId(n: number): string {
  return `d0000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
}

export interface SeedDeps { deps: AppDeps; clock: SeedClock }

/** Deterministic deps for one seed run, against `db` with `kek`. */
export function seedDeps(db: Db, kek: Uint8Array, blobs: BlobStore,
  seed: number): SeedDeps {
  const clock: SeedClock = { now: new Date("2026-09-01T05:00:00.000Z"),
    set(iso) {
      const t = new Date(iso);
      if (t < this.now) throw new Error(`seed clock went back to ${iso}`);
      this.now = t;
    } };
  const randomBytes = seededBytes(`payroll-demo-v1:${seed}`);
  let n = 0x100;
  const deps: AppDeps = { db, now: () => clock.now,
    newId: () => demoId(n++), randomBytes,
    keyring: keyringFromKey(kek, randomBytes), log: () => undefined,
    passwordCost: PRODUCTION_PASSWORD_COST,
    calendar: notConnectedCalendar, documents: notConfiguredDocuments,
    access: notConfiguredAccess, blobs, receiptReader: nullReceiptReader,
    channels: demoChannelPorts().ports, pdf: demoPdfRenderer() };
  return { deps, clock };
}
