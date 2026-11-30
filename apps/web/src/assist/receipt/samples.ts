import type { Pair } from "../rule-types";

/**
 * Four fictional sample receipts, as text, so the scanner can be tried
 * without a real receipt: a taxi fare, a restaurant bill with VAT, a
 * receipt in Arabic with Arabic digits, and one whose total is missing.
 * The merchants, numbers and the TRN are invented.
 */
export interface Sample { id: string; title: Pair; text: string }

const join = (...l: string[]): string => l.join("\n");

export const SAMPLES: readonly Sample[] = [
  { id: "taxi", title: ["Taxi fare", "أجرة تاكسي"],
    text: join("Sandstone Cab Co.", "Receipt no 4471",
      "Date: 15/10/2026  18:42", "Pickup: Business Bay",
      "Drop: Dubai Marina", "Fare      AED 42.00", "Salik      AED 4.00",
      "Total      AED 46.00", "Paid by card") },
  { id: "meal", title: ["Restaurant bill with VAT",
    "فاتورة مطعم مع ضريبة"],
  text: join("Merchant: Palm Terrace Kitchen", "Tax invoice",
    "TRN 100234567800003", "Date: 2026-10-08",
    "2 x Grilled hammour     120.00", "Soft drinks             18.00",
    "Subtotal               138.00", "VAT 5%                   6.90",
    "Total (incl. VAT)      144.90", "All amounts in AED") },
  { id: "arabic", title: ["Receipt in Arabic", "إيصال بالعربية"],
    text: join("مكتبة الواحة للقرطاسية", "فاتورة ضريبية",
      "الرقم الضريبي: ١٠٠٣٤٥٦٧٨٩٠٠٠٠٣", "التاريخ: ٠٩/١٠/٢٠٢٦",
      "أقلام وأوراق       ٥٨٫٠٠", "المجموع قبل الضريبة: ٥٨٫٠٠",
      "ضريبة القيمة المضافة ٥٪: ٢٫٩٠", "الإجمالي: ٦٠٫٩٠ د.إ") },
  { id: "no-total", title: ["Receipt with no total",
    "إيصال بلا مجموع"],
  text: join("Desert Bloom Stationery", "Receipt", "Date: 3 October 2026",
    "Notebook A4 x 4        28.00", "Ink cartridge          65.50",
    "Pens (box)             12.25", "Thank you") },
];

export const sampleById = (id: string): Sample | undefined =>
  SAMPLES.find((s) => s.id === id);
