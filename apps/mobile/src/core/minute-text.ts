/** 545 -> "09:05": a minute of the day as 24-hour clock text. */
export function minuteText(minute: number): string {
  if (!Number.isInteger(minute) || minute < 0 || minute >= 1440) {
    throw new RangeError(`minuteText: bad minute: ${minute}`);
  }
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(minute / 60))}:${p(minute % 60)}`;
}
