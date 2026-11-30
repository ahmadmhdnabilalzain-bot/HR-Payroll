import {
  createCipheriv,
  createDecipheriv,
  randomBytes as nodeRandomBytes,
} from "node:crypto";
import { parseMasterKey } from "../config-ops";
import { keyringFromKeys, type Keyring } from "./keyring";

/**
 * Master key source: where the keyring's master keys come from.
 *
 * The keyring takes a list of 32 byte master keys, the current one
 * first (see `keyringFromKeys`). A source returns exactly that list,
 * so a deployment can fetch it from a key service instead of the
 * environment. Built here: the interface, an environment source that
 * matches today's start-up, and a TEST ONLY in-memory adapter. No
 * real key service adapter exists in this repository.
 *
 * NOT wired into main.ts: the start-up path still reads
 * PAYROLL_MASTER_KEY through `loadConfig`. `keyringFromSource` sits
 * beside it for a later change.
 */
export interface MasterKeys {
  /** 32 byte master keys, the current one first, then older ones. */
  keys: Uint8Array[];
}

export interface MasterKeySource {
  /** Called once at start. Throws a `MasterKeySourceError` on failure. */
  load(): Promise<MasterKeys>;
}

export type SourceFailure =
  | "unavailable" | "denied" | "bad-key" | "not-configured" | "unknown";

/** A refusal whose text never holds key material or provider text. */
export class MasterKeySourceError extends Error {
  constructor(readonly code: SourceFailure) {
    super(`master key source failed: ${code}`);
    this.name = "MasterKeySourceError";
  }
}

type Env = Record<string, string | undefined>;

/** The current behaviour: PAYROLL_MASTER_KEY(_PREVIOUS), base64. */
export class EnvMasterKeySource implements MasterKeySource {
  constructor(private readonly env: Env) {}

  load(): Promise<MasterKeys> {
    const current = parseMasterKey(this.env.PAYROLL_MASTER_KEY);
    if (current === null) {
      return Promise.reject(new MasterKeySourceError("bad-key"));
    }
    const keys: Uint8Array[] = [current];
    const list = (this.env.PAYROLL_MASTER_KEY_PREVIOUS ?? "").trim();
    if (list !== "") {
      for (const part of list.split(",")) {
        const key = parseMasterKey(part.trim());
        if (key === null) {
          return Promise.reject(new MasterKeySourceError("bad-key"));
        }
        keys.push(key);
      }
    }
    return Promise.resolve({ keys });
  }
}

/**
 * Loads once and builds the keyring. Any failure becomes a
 * `MasterKeySourceError` with a fixed code: the underlying message is
 * dropped, since it might quote a secret. Nothing is logged here.
 */
export async function keyringFromSource(source: MasterKeySource,
  random: (n: number) => Uint8Array): Promise<Keyring> {
  let loaded: MasterKeys;
  try {
    loaded = await source.load();
  } catch (e) {
    throw e instanceof MasterKeySourceError ? e
      : new MasterKeySourceError("unknown");
  }
  try {
    return keyringFromKeys(loaded.keys, random);
  } catch {
    // Wrong length, a repeat or an empty list: say so, show nothing.
    throw new MasterKeySourceError("bad-key");
  }
}

/** What a key service client must offer; a real adapter implements it. */
export interface WrappedMasterKey {
  version: number;
  blob: Uint8Array;
}

export interface KmsClient {
  /** Wrapped master keys, newest first. */
  listWrapped(): Promise<WrappedMasterKey[]>;
  /** The plain 32 byte master key for one wrapped entry. */
  unwrap(entry: WrappedMasterKey): Promise<Uint8Array>;
}

/** A source over any `KmsClient`: unwraps each version, newest first. */
export class KmsMasterKeySource implements MasterKeySource {
  constructor(private readonly client: KmsClient) {}

  async load(): Promise<MasterKeys> {
    const entries = await this.client.listWrapped();
    const keys: Uint8Array[] = [];
    for (const e of entries) keys.push(await this.client.unwrap(e));
    return { keys };
  }
}

const IV = 12;
const TAG = 16;

/**
 * TEST ONLY. An in-memory stand-in for a key service: it wraps master
 * keys under a key-encryption key (KEK) with AES-256-GCM, keeps
 * versions, and can simulate an outage or denied access. It is not a
 * key service, keeps everything in process memory and must never be
 * used to protect real data.
 */
export class LocalTestKmsAdapter implements KmsClient {
  private readonly versions: WrappedMasterKey[] = [];
  private down = false;
  private denied = false;

  constructor(private readonly kek: Uint8Array,
    private readonly random: (n: number) => Uint8Array =
      (n) => new Uint8Array(nodeRandomBytes(n))) {
    if (kek.length !== 32) {
      throw new MasterKeySourceError("bad-key");
    }
  }

  simulateOutage(on: boolean): void { this.down = on; }
  simulateDenied(on: boolean): void { this.denied = on; }

  private gate(): void {
    if (this.down) throw new MasterKeySourceError("unavailable");
    if (this.denied) throw new MasterKeySourceError("denied");
  }

  private aad(version: number): Buffer {
    return Buffer.from(`test-kms:master:v${version}`, "utf8");
  }

  /** Wraps `master` as the new current version; returns its number. */
  addVersion(master: Uint8Array): number {
    this.gate();
    if (master.length !== 32) throw new MasterKeySourceError("bad-key");
    const version = (this.versions[0]?.version ?? 0) + 1;
    const iv = this.random(IV);
    const c = createCipheriv("aes-256-gcm", this.kek, iv);
    c.setAAD(this.aad(version));
    const ct = Buffer.concat([c.update(master), c.final()]);
    const blob = new Uint8Array(Buffer.concat([iv, c.getAuthTag(), ct]));
    this.versions.unshift({ version, blob });
    return version;
  }

  /** Drops versions older than `keep` newest ones (retire old keys). */
  retireOlderThan(keep: number): void {
    this.versions.splice(keep);
  }

  listWrapped(): Promise<WrappedMasterKey[]> {
    try {
      this.gate();
    } catch (e) {
      return Promise.reject(e);
    }
    return Promise.resolve(this.versions.map((v) => ({ ...v })));
  }

  unwrap(entry: WrappedMasterKey): Promise<Uint8Array> {
    try {
      this.gate();
      const b = Buffer.from(entry.blob);
      const d = createDecipheriv("aes-256-gcm", this.kek,
        b.subarray(0, IV), { authTagLength: TAG });
      d.setAAD(this.aad(entry.version));
      d.setAuthTag(b.subarray(IV, IV + TAG));
      const plain = Buffer.concat([d.update(b.subarray(IV + TAG)),
        d.final()]);
      return Promise.resolve(new Uint8Array(plain));
    } catch (e) {
      return Promise.reject(e instanceof MasterKeySourceError ? e
        : new MasterKeySourceError("bad-key"));
    }
  }
}
