/**
 * The sandbox's "Amount a month" list. Each option's value is its
 * position in the list, never the amount: an amount is money, and Hide
 * amounts must mask every place one sits, the DOM value included.
 */
export type MonthlyChoice = { readonly monthly: unknown };

/** The option value for the list entry whose amount is `monthly`. */
export function monthlyOptionValue<T extends MonthlyChoice>(
  list: readonly T[], monthly: T["monthly"]): string {
  return String(list.findIndex((x) => x.monthly === monthly));
}

/**
 * The amount the option at `value` stands for, or null when `value` is
 * not a whole position in the list (an empty or odd value is refused,
 * never read as the first entry).
 */
export function monthlyFromOption<T extends MonthlyChoice>(
  list: readonly T[], value: string): T["monthly"] | null {
  if (!/^\d+$/.test(value)) return null;
  const x = list[Number(value)];
  return x === undefined ? null : x.monthly;
}
