/**
 * Arabic twins for the demo's own descriptive text (item notes, movement
 * references and notes, hold references, transfer and count notes). They
 * are shown only when the text is exactly a seeded one and the page is in
 * Arabic. Supplier names and codes are data and stay as they are; what
 * people type themselves is never translated.
 */
const AR_DATA: Readonly<Record<string, string>> = {
  "Entered twice": "سُجّلت مرتين",
  "Main store count, tape and USB sticks corrected":
    "جرد المخزن الرئيسي: تصحيح الشريط ومفاتيح USB",
  "Depot and shelf bin.": "المستودع وحاوية الرف.",
  "Fits the two floor printers.": "يناسب طابعتي الطابق.",
  "Bought in five litre cans.": "يُشترى في عبوات من خمسة لترات.",
  "Cut from the drum.": "يُقصّ من البكرة.",
  "Issued to site visitors.": "يُصرف لزوار الموقع.",
  "Opening count": "جرد الافتتاح",
  "Print room": "غرفة الطباعة",
  "Training room": "غرفة التدريب",
  "Site gloves": "قفازات الموقع",
  "Site cleaning": "تنظيف الموقع",
  "Washrooms": "دورات المياه",
  "Client event": "فعالية العملاء",
  "Site cabling": "تمديد كابلات الموقع",
  "Floor printers": "طابعات الطابق",
  "Visitor issue": "صرف للزوار",
  "Cracked in storage": "تصدّع أثناء التخزين",
  "Pens to the shelf bin": "أقلام إلى حاوية الرف",
  "Gloves for the main store": "قفازات للمخزن الرئيسي",
  "Training room set-up": "تجهيز غرفة التدريب",
  "Main store count, cable and mouse corrected":
    "جرد المخزن الرئيسي، تصحيح الكابل والفأرة",
  "Monthly count of the site store": "الجرد الشهري لمخزن الموقع",
};

/** The text in the page's language when it is one of the seeded lines. */
export function dataText(lang: "en" | "ar", text: string): string {
  if (lang !== "ar") return text;
  if (/^count-\d+$/.test(text)) return `جرد ${text.toUpperCase()}`;
  const made = /^Count (count-\d+): (.+)$/.exec(text);
  if (made !== null) return `جرد ${made[1]!.toUpperCase()}: ${made[2]}`;
  return AR_DATA[text] ?? text;
}
