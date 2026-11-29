import { buildPack, type TenantPack } from "../src/pack";

/**
 * The demo insurer's client layer (a pack): only what is special about
 * this client. Everything else comes from the base and insurer layers.
 * Fictional company, fictional address.
 *
 * The salary-file route is the insurer layer's `unconfirmed`: whether
 * the labour ministry's wage-system exclusion reaches an insurer is not
 * settled in any text read (register SP01), so the company records its
 * own evidence before switching the route off, and the product states
 * no value as lawful.
 *
 * The regulated roles are the company's own entries (a sample list of
 * the kind of role an insurer keeps records for); the product ships no
 * list of its own and states nothing about what a regulator requires
 * (register IN02, P01, P02).
 */
export const NAJMA: TenantPack = buildPack({
  packFormat: 1,
  manifest: {
    id: "najma-demo",
    kind: "client",
    extends: ["base@1", "sector-insurer@1"],
    version: "1.0.0",
    createdAt: "2026-11-29",
    author: "demo",
  },
  config: {
    identity: {
      name: "Najma Demo Insurance",
      nameAr: "نجمة للتأمين التجريبية",
      legalName: "Najma Demo Insurance (fictional)",
      emirate: "Dubai",
      address: ["Head office, Sheikh Zayed Road",
        "P.O. Box 0000, Dubai", "United Arab Emirates",
        "Tel +971 0 000 0000, a fictional company"],
      letterhead: { tagline: "Human resources and payroll",
        footer: "Fictional demo data" },
    },
    words: { employer: "Najma Demo Insurance" },
    wordsAr: { employer: "نجمة للتأمين التجريبية" },
    modules: {
      commissions: { enabled: true, flags: {},
        settings: { clawbackWindowDays: 60, carryForward: true } },
    },
    regulated: {
      roles: { $add: [
        { id: "chief-executive", expiryOwner: "hr",
          fields: ["Reference", "Recorded on", "Expires on"] },
        { id: "head-of-compliance", expiryOwner: "hr",
          fields: ["Reference", "Recorded on", "Expires on"] },
        { id: "head-of-risk", expiryOwner: "hr",
          fields: ["Reference", "Recorded on", "Expires on"] },
        { id: "head-of-internal-audit", expiryOwner: "hr",
          fields: ["Reference", "Recorded on", "Expires on"] },
        { id: "head-of-finance", expiryOwner: "hr",
          fields: ["Reference", "Recorded on", "Expires on"] },
      ] },
    },
    kind: "sandbox",
  },
  assets: {},
});
