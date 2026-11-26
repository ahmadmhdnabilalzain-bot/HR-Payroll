import { z } from "zod";
import { Exposure } from "../owner/deadlines";
import { IsoDate, Money, text } from "../primitives";
import { ParamView } from "./parameters";
import {
  EINVOICE_PROVIDER_NOTE,
  FINE_EXPOSURE_NOTE,
  TAX_NOT_ADVICE,
} from "./statements";

export const ReadinessStepId = z.enum(["revenue-band-confirmed",
  "provider-shortlisted", "provider-appointed", "endpoints-registered",
  "test-exchange-done", "staff-briefed", "live"]);
export type ReadinessStepId = z.infer<typeof ReadinessStepId>;

const Text = text(1, 120);

const bodyFields = {
  providerName: Text.nullable(),
  appointedOn: IsoDate.nullable(),
  contractReference: Text.nullable(),
  testExchangeOn: IsoDate.nullable(),
  liveOn: IsoDate.nullable(),
  steps: z.object(Object.fromEntries(ReadinessStepId.options.map((k) =>
    [k, z.boolean().optional()]))).strict(),
};

export const ReadinessBody = z.object(bodyFields);
export type ReadinessBody = z.infer<typeof ReadinessBody>;

export const ReadinessPut = z.object({
  ...bodyFields,
  expectedVersion: z.number().int().min(0),
}).refine((b) => b.appointedOn === null || b.providerName !== null,
  { message: "an appointment names the provider", path: ["appointedOn"] })
  .refine((b) => b.liveOn === null || b.appointedOn !== null,
    { message: "going live needs an appointment", path: ["liveOn"] });
export type ReadinessPut = z.infer<typeof ReadinessPut>;

export const ReadinessWarning = z.enum(["TAX_GROUP_TIN_NOT_USABLE",
  "NO_TRN_FOR_PARTICIPANT_ID", "BAND_UNKNOWN", "APPOINTMENT_OVERDUE",
  "COUNTS_ONLY_PRODUCT_INVOICES", "INBOUND_SYNC_STALLED"]);

export const EinvoicingReadiness = z.object({
  version: z.number().int().min(0),
  band: z.enum(["large", "small", "unknown"]),
  bandBasis: z.object({ revenue: Money.nullable(),
    periodEnd: IsoDate.nullable() }),
  appointBy: IsoDate.nullable(),
  goLive: IsoDate.nullable(),
  daysToAppointBy: z.number().int().nullable(),
  daysToGoLive: z.number().int().nullable(),
  provider: z.object({ name: z.string(), appointedOn: IsoDate.nullable(),
    contractReference: z.string().nullable() }).nullable(),
  participantId: z.object({ scheme: z.string(), id: z.string() })
    .nullable(),
  steps: z.array(z.object({ id: ReadinessStepId, done: z.boolean() })),
  warnings: z.array(ReadinessWarning),
  exposure: z.object({ appointment: Exposure, missingDocuments: Exposure,
    ftaReporting: Exposure }),
  deadlineRules: z.array(ParamView),
  exposureNote: z.literal(FINE_EXPOSURE_NOTE),
  providerNote: z.literal(EINVOICE_PROVIDER_NOTE),
  note: z.literal(TAX_NOT_ADVICE),
});
export type EinvoicingReadiness = z.infer<typeof EinvoicingReadiness>;
