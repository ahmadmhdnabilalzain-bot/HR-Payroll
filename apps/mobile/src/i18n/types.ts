export type PluralForm =
  | "zero" | "one" | "two" | "few" | "many" | "other";

/** Plural forms keyed by CLDR category; `other` is required. */
export type Plural =
  Readonly<Partial<Record<PluralForm, string>> & { other: string }>;

export type Msg = string | Plural;
