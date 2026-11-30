/**
 * The demo partner's SAMPLE quote sheet: made-up rates and a made-up
 * fee, for the demo only. They are not market data and not a quote from
 * any exchange or bank. A rate is units of the other currency for one
 * dirham, in millionths, so the arithmetic stays in whole numbers.
 */
export interface SampleCurrency {
  code: string;
  name: { en: string; ar: string };
  /** Units of the currency for 1 AED, times 1,000,000 (SAMPLE). */
  rateMicro: bigint;
}

export const SAMPLE_CURRENCIES: readonly SampleCurrency[] = [
  { code: "INR", name: { en: "Indian rupee", ar: "الروبية الهندية" },
    rateMicro: 22_500_000n },
  { code: "PKR", name: { en: "Pakistani rupee", ar: "الروبية الباكستانية" },
    rateMicro: 76_000_000n },
  { code: "PHP", name: { en: "Philippine peso", ar: "البيزو الفلبيني" },
    rateMicro: 15_500_000n },
  { code: "EGP", name: { en: "Egyptian pound", ar: "الجنيه المصري" },
    rateMicro: 13_000_000n },
  { code: "USD", name: { en: "US dollar", ar: "الدولار الأمريكي" },
    rateMicro: 270_000n },
];

/** The sample fee for one instruction, in fils of AED (10.00 AED). */
export const SAMPLE_FEE_FILS = 1_000n;
