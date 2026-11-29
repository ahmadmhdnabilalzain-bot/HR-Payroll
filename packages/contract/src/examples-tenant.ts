const USER = "7b1e0f84-0000-4000-8000-000000000f01";
const AT = "2026-11-30T08:00:00.000Z";
const DIGEST = `sha256-${"b".repeat(64)}`;

const view = {
  name: "Example Company LLC", nameAr: null, sector: "sme",
  subProfile: null, kind: "production", wpsRoute: "required",
  profileState: "set",
  words: { theEmployer: "the company", TheEmployer: "The company" },
  wordsAr: { theEmployer: "الشركة", TheEmployer: "الشركة" },
  modules: { commissions: { enabled: false, flags: {} } },
  version: 2,
};

const ref = { version: 2, digest: DIGEST, source: "pack" };

/** One valid example per tenant configuration response schema. */
export const TENANT_EXAMPLES: Readonly<Record<string, unknown>> = {
  TenantConfigView: view,
  TenantConfigFull: {
    view, config: { sector: { profile: "sme", subProfile: null } },
    provenance: { "sector.profile": "sector" }, current: ref,
    clientPackId: "example-company",
  },
  TenantVersionList: { items: [
    { ...ref, appliedBy: USER, reviewedBy: null, createdAt: AT,
      current: true },
    { version: 1, digest: "backfill", source: "backfill", appliedBy: null,
      reviewedBy: null, createdAt: AT, current: false }] },
  TenantVersionView: { ...ref, createdAt: AT,
    pack: { packFormat: 1, config: {} } },
};
