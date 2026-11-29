/**
 * Fictional values of every kind the scrubber must remove. Nothing
 * here belongs to a real person or account.
 */
export const AMOUNTS = ["AED 12,500.00", "12,500.00 AED", "AED 8500",
  "45000", "1 250.75", "3,000", "١٢٬٥٠٠",
  "د.إ 9,800", "9800.50", "AED 50"];

/** The digits a reader could use to recover each amount. */
export const AMOUNT_DIGITS = ["12,500", "12500", "8500", "45000", "1 250",
  "3,000", "١٢", "9,800", "9800", "AED 50"];

export const IBANS = ["AE070331234567890123456", "AE07 0331 2345 6789 0123 456",
  "GB29NWBK60161331926819", "DE89 3704 0044 0532 0130 00"];

export const EIDS = ["784-1990-1234567-1", "784199012345671"];
export const PHONES = ["+971 50 123 4567", "0501234567", "+97144561234"];
export const EMAILS = ["fatima.almansoori@bank.example",
  "ops+tag@client-co.example.ae"];
export const TOKENS = [
  "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.c2lnbmF0dXJlMTIzNDU2",
  "Bearer abcDEF123456ghiJKL789", "hrk_9f8e7d6c5b4a3210aabbccdd",
  "sk_live_51HxYzAbCdEfGhIjKlMn", "a3f9c2e17b8d4a60b1c2d3e4f5a69788",
  "password=hunter2secret", "token: zXy12AbCdEfGhIj",
];
export const UUIDS = ["3f2b8c1e-9d4a-4b6e-8a1f-0c7d5e2a9b34"];
export const NAMES_QUOTED = ["Fatima Al Mansoori", "ahmed", "Omar bin Rashid"];
export const NAMES_PLAIN = ["Fatima Al Mansoori", "Omar bin Rashid",
  "Khalid Hassan"];
export const NAMES_ARABIC = ["فاطمة ال" +
  "منصوري", "أحمد"];

/** A "needle" is text that must not appear anywhere in the output. */
export function compact(s: string): string {
  return s.replace(/[\s,.-]/g, "");
}
