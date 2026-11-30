/**
 * The units of measure a part may use, with their Arabic names. The
 * same ids stock uses, held here so Manufacturing never imports Stock
 * (contract rule 1): delete Stock and this list still stands.
 */
export const UNITS = [
  { id: "each", en: "Each", ar: "قطعة" },
  { id: "box", en: "Box", ar: "صندوق" },
  { id: "carton", en: "Carton", ar: "كرتون" },
  { id: "pack", en: "Pack", ar: "عبوة" },
  { id: "set", en: "Set", ar: "طقم" },
  { id: "kg", en: "Kilogram", ar: "كيلوغرام" },
  { id: "litre", en: "Litre", ar: "لتر" },
  { id: "metre", en: "Metre", ar: "متر" },
  { id: "hour", en: "Hour", ar: "ساعة" },
] as const;
export const UNIT_IDS: readonly string[] = UNITS.map((u) => u.id);
