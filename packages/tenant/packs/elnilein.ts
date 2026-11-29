import { buildPack, type TenantPack } from "../src/pack";

/**
 * The first client's pack (owner ruling 24u): El Nilein Bank, on the
 * bank layer, beside the demo bank. The demo bank is not renamed: its
 * goldens and headline tests depend on it. The people and pay are the
 * demo bank's fictional roster; nothing here describes the client's
 * own staff, pay or records.
 *
 * Only public details are used, read from the client's own site on
 * 29 Nov 2026: the name and its Arabic form (nileinuae.com/ar/), the
 * address and the telephone line (nileinuae.com/contact-us/) and the
 * indigo of the site's buttons and links (#312782; the page's primary
 * colour read #2C3686, so the owner confirms which). No licence number,
 * registration number, e-mail address or regulatory statement is stated,
 * and the legal name is the public name until the client gives its
 * own.
 *
 * Brand: the colour is used inside the PDF letterhead only, never on
 * the app screens (theme stays ours). The logo is a slot
 * (`logoAssetId`): the file is not in the repository, and the
 * letterhead draws the name as a wordmark while the slot is empty.
 * A tenant with a brand colour or logo carries `demoMark`, so every
 * PDF, CSV and Excel file it makes says "Demo, sample data".
 */
export const ELNILEIN: TenantPack = buildPack({
  packFormat: 1,
  manifest: {
    id: "elnilein-demo",
    kind: "client",
    extends: ["base@1", "sector-bank@1"],
    version: "1.0.0",
    createdAt: "2026-11-29",
    author: "demo",
  },
  config: {
    identity: {
      name: "El Nilein Bank",
      nameAr: "بنك النيلين",
      legalName: "El Nilein Bank",
      emirate: "Abu Dhabi",
      address: ["Sultan Bin Nahyan Building", "Al Danah Zone 1",
        "Abu Dhabi", "Tel +971 2 626 9995"],
      phone: "+97126269995",
      letterhead: { tagline: "Human resources and payroll",
        footer: "Demo, sample data", logoAssetId: "elnilein-logo",
        brandColour: "#312782", demoMark: true },
    },
    words: { employer: "El Nilein Bank",
      payrollBankName: "El Nilein Bank" },
    wordsAr: { employer: "بنك النيلين", payrollBankName: "بنك النيلين" },
    // The idle reminder (apps/web/src/session): ten minutes, not the
    // default fifteen. The other settings keep their defaults.
    modules: {
      session: { enabled: true, flags: {},
        settings: { idleMinutes: 10 } },
    },
    kind: "sandbox",
  },
  assets: {},
});
