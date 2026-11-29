import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  hkdfSync,
} from "node:crypto";

/**
 * Field encryption: one AES-256-GCM data key (DEK) per company, wrapped
 * by a key derived from the master key (KEK). Cipher text is
 * `v1.<keyId>.<base64url iv|tag|ct>`; the key id names the master key
 * so a later rotation can tell old from new. AAD is
 * `<companyId>:<table>:<column>:<rowId>`, so a value cannot be moved
 * to another row, column or company.
 *
 * Rotation (LEDGER 24ai). The keyring holds a list of master keys, the
 * current one first. Everything new is sealed with the current key;
 * a wrapped DEK or a global value is opened with the key its id names,
 * so an older key still opens what it sealed until `rewrapDek` and
 * `resealGlobal` (the `rotate-master-key` job) have moved every value to
 * the current key and the older key is taken out of the environment.
 * Field values are sealed with the company DEK, which a rotation does
 * not change, so they keep opening whatever id they carry. `derive` is
 * pinned to the oldest key in the list (see its note).
 */
/** One company's data key, unwrapped once. */
export interface CompanyKey {
  encrypt(aad: string, plain: string): string;
  decrypt(aad: string, cipher: string): string;
  /** Keyed fingerprint (HMAC-SHA256 under a key derived from the DEK). */
  mac(label: string, data: string): string;
  /** File bytes: `0x01 | iv(12) | tag(16) | ct`, same key and AAD rule. */
  encryptBytes(aad: string, plain: Uint8Array): Uint8Array;
  decryptBytes(aad: string, cipher: Uint8Array): Uint8Array;
}

export interface Keyring {
  wrapNewDek(companyId: string): { dekWrapped: string };
  companyKey(dekWrapped: string, companyId: string): CompanyKey;
  encrypt(dekWrapped: string, aad: string, plain: string): string;
  decrypt(dekWrapped: string, aad: string, cipher: string): string;
  encryptGlobal(aad: string, plain: string): string;
  decryptGlobal(aad: string, cipher: string): string;
  /**
   * HKDF-SHA256 over the master key (empty salt, 32 bytes) for a
   * purpose named by `info` (e.g. "payroll/wa-action/v1").
   */
  derive(info: string): Uint8Array;
  /** The id of the current master key (the `<keyId>` of new values). */
  readonly currentKeyId: string;
  /** The master key id a v1 value names, or null when it is not one. */
  sealedWith(cipher: string): string | null;
  /** The same DEK, wrapped under the current master key. */
  rewrapDek(dekWrapped: string, companyId: string): string;
  /** The same global value, sealed under the current master key. */
  resealGlobal(aad: string, cipher: string): string;
}

const IV_LEN = 12;
const TAG_LEN = 16;
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type Random = (n: number) => Uint8Array;

function seal(key: Uint8Array, kid: string, aad: string,
  plain: Uint8Array, iv: Uint8Array): string {
  const c = createCipheriv("aes-256-gcm", key, iv);
  c.setAAD(Buffer.from(aad, "utf8"));
  const ct = Buffer.concat([c.update(plain), c.final()]);
  const packed = Buffer.concat([iv, c.getAuthTag(), ct]);
  return `v1.${kid}.${packed.toString("base64url")}`;
}

function open(key: Uint8Array, kid: string | null, aad: string,
  cipher: string): Buffer {
  const [v, id, body] = cipher.split(".");
  if (v !== "v1" || body === undefined) {
    throw new Error("unknown cipher format");
  }
  // `kid` null: a value sealed with a company DEK, which no rotation
  // changes, so the id it carries is only a label.
  if (kid !== null && id !== kid) {
    throw new Error("cipher made with another master key");
  }
  const packed = Buffer.from(body, "base64url");
  if (packed.length < IV_LEN + TAG_LEN) throw new Error("cipher too short");
  // The tag length is pinned: a shorter tag is never accepted.
  const d = createDecipheriv("aes-256-gcm", key,
    packed.subarray(0, IV_LEN), { authTagLength: TAG_LEN });
  d.setAAD(Buffer.from(aad, "utf8"));
  d.setAuthTag(packed.subarray(IV_LEN, IV_LEN + TAG_LEN));
  return Buffer.concat([d.update(packed.subarray(IV_LEN + TAG_LEN)),
    d.final()]);
}

const BYTES_V1 = 0x01;

function sealBytes(key: Uint8Array, aad: string, plain: Uint8Array,
  iv: Uint8Array): Uint8Array {
  const c = createCipheriv("aes-256-gcm", key, iv);
  c.setAAD(Buffer.from(aad, "utf8"));
  const ct = Buffer.concat([c.update(plain), c.final()]);
  return new Uint8Array(Buffer.concat([Buffer.from([BYTES_V1]), iv,
    c.getAuthTag(), ct]));
}

function openBytes(key: Uint8Array, aad: string,
  cipher: Uint8Array): Uint8Array {
  if (cipher.length < 1 + IV_LEN + TAG_LEN || cipher[0] !== BYTES_V1) {
    throw new Error("unknown byte cipher format");
  }
  const b = Buffer.from(cipher.buffer, cipher.byteOffset, cipher.length);
  const d = createDecipheriv("aes-256-gcm", key,
    b.subarray(1, 1 + IV_LEN), { authTagLength: TAG_LEN });
  d.setAAD(Buffer.from(aad, "utf8"));
  d.setAuthTag(b.subarray(1 + IV_LEN, 1 + IV_LEN + TAG_LEN));
  return new Uint8Array(Buffer.concat([
    d.update(b.subarray(1 + IV_LEN + TAG_LEN)), d.final()]));
}

function companyOf(aad: string): string {
  const id = aad.split(":")[0] ?? "";
  if (!UUID.test(id)) throw new Error("AAD must start with a company id");
  return id;
}

/** HKDF-SHA256 subkeys: one for wrapping DEKs, one for global values. */
function subkey(kek: Uint8Array, info: string): Uint8Array {
  return new Uint8Array(hkdfSync("sha256", kek, new Uint8Array(0),
    `payroll:${info}`, 32));
}

/** One company's key: every AAD must start with that company's id. */
function keyOf(dek: Uint8Array, kid: string, companyId: string,
  random: Random): CompanyKey {
  const macKey = subkey(dek, "company-mac");
  const own = (aad: string) => {
    if (companyOf(aad) !== companyId) throw new Error("AAD company");
    return aad;
  };
  return {
    encrypt: (aad, plain) => seal(dek, kid, own(aad),
      Buffer.from(plain, "utf8"), random(IV_LEN)),
    decrypt: (aad, cipher) =>
      open(dek, null, own(aad), cipher).toString("utf8"),
    mac: (label, data) => createHmac("sha256", macKey)
      .update(`${label}:${data}`, "utf8").digest("hex"),
    encryptBytes: (aad, plain) => sealBytes(dek, own(aad), plain,
      random(IV_LEN)),
    decryptBytes: (aad, cipher) => openBytes(dek, own(aad), cipher),
  };
}

interface MasterKey {
  kek: Uint8Array;
  kid: string;
  wrapKey: Uint8Array;
  globalKey: Uint8Array;
}

function masterKey(kek: Uint8Array): MasterKey {
  if (kek.length !== 32) throw new Error("master key must be 32 bytes");
  return { kek, kid: createHash("sha256").update(kek).digest("hex")
    .slice(0, 8), wrapKey: subkey(kek, "kek-wrap"),
  globalKey: subkey(kek, "kek-global") };
}

/** One master key, no older ones (tests and tools). */
export function keyringFromKey(kek: Uint8Array, random: Random): Keyring {
  return keyringFromKeys([kek], random);
}

/**
 * `keks[0]` is the current master key; the rest are older ones that
 * only open what they sealed. Needs at least one key, and no repeats.
 */
export function keyringFromKeys(keks: readonly Uint8Array[],
  random: Random): Keyring {
  const keys = keks.map(masterKey);
  const cur = keys[0];
  if (cur === undefined) throw new Error("a master key is required");
  if (new Set(keys.map((k) => k.kid)).size !== keys.length) {
    throw new Error("a master key is listed twice");
  }
  const dekAad = (aad: string) => `${companyOf(aad)}:dek`;
  const named = (cipher: string): string | null => {
    const [v, id] = cipher.split(".");
    return v === "v1" && id !== undefined ? id : null;
  };
  /** The master key a wrapped or global value names, else an error. */
  const keyFor = (cipher: string): MasterKey =>
    keys.find((k) => k.kid === named(cipher)) ??
    ((): never => { throw new Error("cipher made with another master " +
      "key"); })();
  const unwrap = (wrapped: string, aad: string) => {
    const k = keyFor(wrapped);
    return open(k.wrapKey, k.kid, dekAad(aad), wrapped);
  };
  const companyKey = (wrapped: string, companyId: string): CompanyKey =>
    keyOf(unwrap(wrapped, companyId), cur.kid, companyId, random);
  const openGlobal = (aad: string, cipher: string) => {
    const k = keyFor(cipher);
    return open(k.globalKey, k.kid, aad, cipher);
  };
  // The root: the oldest key. What is derived from it (phone hashes,
  // WhatsApp action links) is stored or issued and cannot be re-derived
  // without the original input, so it stays on the key it began with.
  const root = keys[keys.length - 1]!;
  return {
    currentKeyId: cur.kid,
    sealedWith: named,
    wrapNewDek: (companyId) => ({ dekWrapped: seal(cur.wrapKey, cur.kid,
      dekAad(companyId), random(32), random(IV_LEN)) }),
    companyKey,
    encrypt: (wrapped, aad, plain) => seal(unwrap(wrapped, aad), cur.kid,
      aad, Buffer.from(plain, "utf8"), random(IV_LEN)),
    decrypt: (wrapped, aad, cipher) =>
      open(unwrap(wrapped, aad), null, aad, cipher).toString("utf8"),
    encryptGlobal: (aad, plain) => seal(cur.globalKey, cur.kid, aad,
      Buffer.from(plain, "utf8"), random(IV_LEN)),
    decryptGlobal: (aad, cipher) => openGlobal(aad, cipher)
      .toString("utf8"),
    rewrapDek: (wrapped, companyId) => seal(cur.wrapKey, cur.kid,
      dekAad(companyId), unwrap(wrapped, companyId), random(IV_LEN)),
    resealGlobal: (aad, cipher) => seal(cur.globalKey, cur.kid, aad,
      openGlobal(aad, cipher), random(IV_LEN)),
    derive: (info) => new Uint8Array(hkdfSync("sha256", root.kek,
      new Uint8Array(0), info, 32)),
  };
}
