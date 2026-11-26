import {
  EINVOICE_PROVIDER_NOTE,
  FINE_EXPOSURE_NOTE,
  ReadinessStepId,
  TAX_NOT_ADVICE,
  type EinvoicingReadiness,
  type Exposure,
  type ReadinessBody,
  type TaxProfile,
} from "@payroll/contract";
import {
  appointmentFineExposure,
  EINVOICING_PACKS,
  einvoicingDeadlines,
  missingDocumentFineExposure,
  packParamsView,
  parseAed,
  participantIdFor,
  type Fils,
  type MonthCount,
  type TraceLine,
} from "@payroll/engine";
import { toMoney } from "../db/money";

type View = Omit<EinvoicingReadiness, "version">;
type Warning = View["warnings"][number];

const DAY_MS = 86_400_000;
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

const notAssessed = (reason: string): Exposure =>
  ({ status: "not-assessed", reason });
const computed = (amount: Fils, trace: TraceLine[]): Exposure =>
  amount === 0n ? { status: "none" }
    : { status: "computed", amount: toMoney(amount), trace };

const inForce = (asOf: string) => EINVOICING_PACKS.some((p) =>
  p.effectiveFrom <= asOf && (p.effectiveTo === null ||
    p.effectiveTo >= asOf));

function participant(p: TaxProfile, warnings: Warning[]) {
  if (p.taxGroupMember) {
    warnings.push("TAX_GROUP_TIN_NOT_USABLE");
    if (p.einvoicingTin === null || p.trn === null) return null;
    return { scheme: participantIdFor(p.trn).scheme, id: p.einvoicingTin };
  }
  if (p.trn === null) {
    warnings.push("NO_TRN_FOR_PARTICIPANT_ID");
    return null;
  }
  return participantIdFor(p.trn);
}

interface Dates { band: View["band"]; appointBy: string | null;
  goLive: string | null }

function appointment(d: Dates, body: ReadinessBody, asOf: string,
  warnings: Warning[]): Exposure {
  if (d.appointBy === null) return notAssessed("revenue band unknown");
  // A date still ahead is a plan, not an appointment.
  const on = body.appointedOn !== null && body.appointedOn <= asOf
    ? body.appointedOn : null;
  const t = appointmentFineExposure(d.appointBy, on, asOf);
  if (on === null && t.value.monthsLate > 0) {
    warnings.push("APPOINTMENT_OVERDUE");
  }
  return computed(t.value.amount, t.trace);
}

function missing(d: Dates, asOf: string, counts: MonthCount[],
  warnings: Warning[]): Exposure {
  if (d.goLive === null) return notAssessed("revenue band unknown");
  if (asOf < d.goLive) return { status: "none" };
  warnings.push("COUNTS_ONLY_PRODUCT_INVOICES");
  const t = missingDocumentFineExposure(counts);
  return computed(t.value.amount, t.trace);
}

function dates(p: TaxProfile, asOf: string, warnings: Warning[]): Dates {
  const revenue = p.lastAccountingPeriodRevenue;
  if (revenue === null) warnings.push("BAND_UNKNOWN");
  if (!inForce(asOf)) return { band: "unknown", appointBy: null,
    goLive: null };
  return einvoicingDeadlines(revenue === null ? null : parseAed(revenue),
    asOf).value;
}

/**
 * Pure: band and deadlines from the entered revenue (Ruling 21), fine
 * exposure as estimates (Ruling 22); FTA reporting is never assessed.
 */
function exposures(d: Dates, body: ReadinessBody, asOf: string,
  counts: MonthCount[], warnings: Warning[]): View["exposure"] {
  const fta = notAssessed("reporting timeline not found");
  if (!inForce(asOf)) {
    const off = notAssessed("e-invoicing rules not in force on this date");
    return { appointment: off, missingDocuments: off, ftaReporting: fta };
  }
  return { appointment: appointment(d, body, asOf, warnings),
    missingDocuments: missing(d, asOf, counts, warnings),
    ftaReporting: fta };
}

const daysTo = (asOf: string, date: string | null) =>
  date === null ? null : daysBetween(asOf, date);

export function buildReadiness(p: TaxProfile, body: ReadinessBody,
  asOf: string, counts: MonthCount[] = []): View {
  const warnings: Warning[] = [];
  const d = dates(p, asOf, warnings);
  const participantId = participant(p, warnings);
  const exposure = exposures(d, body, asOf, counts, warnings);
  return { band: d.band, bandBasis: { revenue:
    p.lastAccountingPeriodRevenue, periodEnd: p.lastAccountingPeriodEnd },
  appointBy: d.appointBy, goLive: d.goLive,
  daysToAppointBy: daysTo(asOf, d.appointBy),
  daysToGoLive: daysTo(asOf, d.goLive),
  provider: body.providerName === null ? null : { name: body.providerName,
    appointedOn: body.appointedOn,
    contractReference: body.contractReference },
  participantId, exposure, warnings,
  steps: ReadinessStepId.options.map((id) => ({ id,
    done: body.steps[id] === true })),
  deadlineRules: inForce(asOf) ? packParamsView(EINVOICING_PACKS, asOf)
    : [],
  exposureNote: FINE_EXPOSURE_NOTE, providerNote: EINVOICE_PROVIDER_NOTE,
  note: TAX_NOT_ADVICE };
}
