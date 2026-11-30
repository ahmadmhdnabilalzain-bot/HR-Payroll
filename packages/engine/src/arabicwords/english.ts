const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven",
  "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen",
  "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty",
  "seventy", "eighty", "ninety"];
const SCALES: readonly [number, string][] = [[1_000_000, "million"],
  [1000, "thousand"]];

function underHundred(n: number): string {
  if (n < 20) return ONES[n]!;
  const unit = n % 10;
  const tens = TENS[Math.floor(n / 10)]!;
  return unit === 0 ? tens : `${tens}-${ONES[unit]}`;
}

function underThousand(n: number): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (hundreds === 0) return underHundred(rest);
  const head = `${ONES[hundreds]} hundred`;
  return rest === 0 ? head : `${head} and ${underHundred(rest)}`;
}

/** British English words for a whole number, 0 to 999,999,999. */
export function englishNumberWords(n: number): string {
  if (n === 0) return ONES[0]!;
  const parts: string[] = [];
  let left = n;
  for (const [size, name] of SCALES) {
    const count = Math.floor(left / size);
    if (count > 0) parts.push(`${underThousand(count)} ${name}`);
    left %= size;
  }
  if (left > 0) {
    const tail = underThousand(left);
    const bare = parts.length > 0 && left < 100;
    parts.push(bare ? `and ${tail}` : tail);
  }
  return parts.join(" ");
}
