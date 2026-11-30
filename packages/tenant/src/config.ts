import { z } from "zod";

/**
 * TenantConfig: the resolved configuration of one client (tenant
 * configuration spec, section 2). The stored layers are patches of this
 * shape (merge.ts); only the resolved view is complete. UAE only: the
 * currency and the time zone are fixed.
 */

export const SECTOR_PROFILES = ["bank", "insurer", "sme"] as const;
export const SectorProfile = z.enum(SECTOR_PROFILES);
export type SectorProfile = z.infer<typeof SectorProfile>;

export const SUB_PROFILES = ["hospitality", "logistics", "construction",
  "retail", "professional-services"] as const;
export const SubProfile = z.enum(SUB_PROFILES);
export type SubProfile = z.infer<typeof SubProfile>;

/** The salary-file route (spec 2.5). The product never says which value
 * is lawful: the client decides its own legal settings. */
export const WPS_STATES = ["required", "excluded", "unconfirmed"] as const;
export const WpsState = z.enum(WPS_STATES);
export type WpsState = z.infer<typeof WpsState>;

export const WAGE_DUE_STATES = ["applies", "unconfirmed"] as const;

/** Every word the screens take from the tenant (words.ts). */
export const WORD_KEYS = ["employer", "theEmployer", "TheEmployer",
  "payrollBank", "ThePayrollBank", "payrollBankName", "hq", "site",
  "sites", "salaryFile", "SalaryFile", "fileFormat", "staff"] as const;
export type WordKey = (typeof WORD_KEYS)[number];

const Words = z.strictObject(Object.fromEntries(
  WORD_KEYS.map((k) => [k, z.string()])) as Record<WordKey, z.ZodString>);

const Text = z.string();
const MaybeText = z.string().nullable();

const Identity = z.strictObject({
  name: Text,
  nameAr: MaybeText,
  legalName: Text,
  tradeLicence: z.strictObject({
    number: Text, authority: Text, issuedOn: MaybeText,
    expiresOn: MaybeText,
  }).nullable(),
  taxRegistrationNumber: MaybeText,
  emirate: Text,
  address: z.array(Text),
  phone: MaybeText,
  letterhead: z.strictObject({
    tagline: Text, footer: Text, signatoryLine: MaybeText,
    logoAssetId: MaybeText, logoDarkAssetId: MaybeText,
    /** The brand colour, "#rrggbb": used inside the PDF letterhead only,
     * never on the app screens (owner ruling 24u). */
    brandColour: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable(),
    /** A demo tenant: every PDF, CSV and Excel file says "Demo, sample
     * data". Read from the pack alone; no screen or address switches
     * it off. */
    demoMark: z.boolean(),
    /** Arabic files print their digits as Arabic-Indic (٠١٢) when true;
     * Western (0123) when false or left out. English files never change. */
    arabicIndicDigits: z.boolean().optional(),
  }),
  languages: z.strictObject({
    primary: z.literal("en"), secondary: z.literal("ar"),
    secondaryEnabled: z.boolean(),
  }),
  currency: z.literal("AED"),
  timezone: z.literal("Asia/Dubai"),
});

const Setting = z.union([z.string(), z.number(), z.boolean(), z.null()]);

/** One module's switch, flags and settings (spec 2.4). */
export const ModuleSwitch = z.strictObject({
  enabled: z.boolean(),
  flags: z.record(z.string(), z.boolean()),
  settings: z.record(z.string(), Setting),
});
export type ModuleSwitch = z.infer<typeof ModuleSwitch>;

const Keyed = <T extends z.ZodRawShape>(shape: T) =>
  z.array(z.strictObject({ id: z.string(), ...shape }));

export const TenantConfigSchema = z.strictObject({
  identity: Identity,
  sector: z.strictObject({
    profile: SectorProfile,
    subProfile: SubProfile.nullable(),
  }),
  words: Words,
  /** The same words in Arabic (unreviewed: Arabic stays off until a
   * native review, `identity.languages.secondaryEnabled`). */
  wordsAr: Words,
  modules: z.record(z.string(), ModuleSwitch),
  payroll: z.strictObject({
    wps: WpsState,
    wageDueDate: z.enum(WAGE_DUE_STATES),
  }),
  rulePacks: z.record(z.string(), z.strictObject({
    version: Text, effectiveFrom: Text,
  })),
  reports: z.strictObject({
    packs: z.array(Text),
    dashboards: z.record(z.string(), z.array(Text)),
  }),
  signing: z.strictObject({
    requests: Keyed({ steps: z.array(Text),
      delegationLimit: z.number().nullable() }),
    letters: Keyed({ steps: z.array(Text) }),
  }),
  templates: z.strictObject({
    requests: Keyed({ version: Text }),
    letters: Keyed({ version: Text }),
  }),
  expiry: z.strictObject({
    kinds: Keyed({ warnDays: z.array(z.number().int().positive()),
      owner: Text }),
  }),
  hr: z.strictObject({
    grades: z.strictObject({
      mode: z.enum(["ladder", "company", "none"]),
      ladder: z.array(Text),
    }),
    leavePolicyIds: z.array(Text),
    shiftPolicyIds: z.array(Text),
    holidayCalendar: MaybeText,
    probationMonths: z.number().int().nonnegative().nullable(),
  }),
  finance: z.strictObject({
    chartTemplateId: MaybeText,
    postingRuleSetId: MaybeText,
    vatProfile: MaybeText,
    periodLockPolicy: MaybeText,
  }),
  regulated: z.strictObject({
    enabled: z.boolean(),
    roles: Keyed({ fields: z.array(Text), expiryOwner: Text }),
  }),
  integrations: z.record(z.string(), z.strictObject({
    enabled: z.boolean(), region: MaybeText, dataLeavesUae: z.boolean(),
    /** A reference to a secret, never the secret itself. */
    secretRef: MaybeText,
  })),
  access: z.strictObject({
    roles: Keyed({ label: Text, grants: z.array(Text) }),
    chairmanReadOnly: z.boolean(),
    itSeesPay: z.literal(false),
  }),
  retention: z.strictObject({
    classes: Keyed({
      years: z.number().positive().nullable(),
      /** The citation behind the period; null while none is sourced. */
      basis: MaybeText,
      action: z.enum(["review", "anonymise"]),
      legalHold: z.boolean(),
    }),
    /** A person's data removed on request (anonymised, LEDGER 24dc):
     * the client's policy. Absent means off. */
    removalOnRequest: z.boolean().optional(),
  }),
  security: z.strictObject({
    mfaRoles: z.array(Text),
    sessionIdleMinutes: z.number().int().positive(),
    sessionAbsoluteMinutes: z.number().int().positive(),
    ipAllowList: z.array(Text),
    passwordMinLength: z.number().int().positive(),
    externalShare: z.strictObject({ allowed: z.boolean(),
      expiryDays: z.number().int().positive() }),
    stepUpIbanChange: z.boolean(),
    hideAmountsDefault: z.boolean(),
  }),
  onboarding: z.strictObject({
    steps: Keyed({
      state: z.enum(["todo", "doing", "blocked", "done"]),
      owner: MaybeText, evidence: MaybeText, date: MaybeText,
    }),
  }),
  kind: z.enum(["production", "sandbox"]),
});

export type TenantConfig = z.infer<typeof TenantConfigSchema>;

/** The values a layer may hold: any subset, and patches for keyed
 * arrays (merge.ts). Validated by resolving it onto a full base. */
export type Json = null | boolean | number | string | Json[] |
  { [k: string]: Json };
export type Layer = { [k: string]: Json };

/** Layer names, lowest first (spec 3.3). */
export const LAYER_NAMES = ["base", "sector", "sub-profile",
  "client"] as const;
export type LayerName = (typeof LAYER_NAMES)[number];
