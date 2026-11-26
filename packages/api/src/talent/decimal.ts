/**
 * KPI values: decimal strings scaled by 10^4 into bigint (Ruling 28).
 * Pure module; never a float.
 */
const SCALE = 10_000n;
const RE = /^(-?)(\d{1,12})(?:\.(\d{1,4}))?$/;

/** `"12.5"` is `125000n`. Throws on anything not a `Decimal`. */
export function parseDecimal(s: string): bigint {
  const m = RE.exec(s);
  if (m === null) throw new Error(`not a decimal: ${s}`);
  const v = BigInt(m[2]!) * SCALE + BigInt((m[3] ?? "").padEnd(4, "0"));
  return m[1] === "-" ? -v : v;
}

/** Shortest form: `125000n` is `"12.5"`, `-5000n` is `"-0.5"`. */
export function formatDecimal(v: bigint): string {
  const neg = v < 0n;
  const a = neg ? -v : v;
  const whole = (a / SCALE).toString();
  const frac = (a % SCALE).toString().padStart(4, "0").replace(/0+$/, "");
  const text = frac === "" ? whole : `${whole}.${frac}`;
  return neg && a !== 0n ? `-${text}` : text;
}
