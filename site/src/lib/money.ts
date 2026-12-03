/** Fils (integer, as a digit string) to "15,166.67". Western digits. */
export function formatFils(fils: string | bigint): string {
  const n = BigInt(fils);
  const sign = n < 0n ? "-" : "";
  const abs = n < 0n ? -n : n;
  const whole = (abs / 100n).toString().replace(/\B(?=(\d{3})+$)/g, ",");
  const cents = (abs % 100n).toString().padStart(2, "0");
  return `${sign}${whole}.${cents}`;
}

/** Integer division rounded half up, as the engine's HALF_UP mode. */
export function divHalfUp(num: bigint, den: bigint): bigint {
  if (den <= 0n || num < 0n) throw new RangeError("unsupported operands");
  return (2n * num + den) / (2n * den);
}
