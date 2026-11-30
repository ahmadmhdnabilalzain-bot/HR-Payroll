import type { MktAction } from "../../src/marketing/actions";
import { MKT_INITIAL } from "../../src/marketing/model";
import { reduceMkt, type MktHost } from "../../src/marketing/state";

/** Shared setup for the Marketing foundation tests. */
export const TODAY = "2026-10-27";
type Bits = Pick<MktHost, "role" | "seatGrants" | "readOnly">;
export const seat = (role: Bits["role"], ...g: string[]): Bits =>
  ({ role, seatGrants: g as never, readOnly: false });
export const HR = seat("hr");
export const MGR = seat("employee", "marketing_manager");
export const EXEC = seat("employee", "marketing_exec");
export const FIN = seat("employee", "finance_officer");
export const NONE = seat("employee");
export const IT = seat("it");
export const OWNER = "emp-011";
export const BOSS = "emp-012";
export const base = { by: OWNER, on: TODAY };

export const host = (b: Bits): MktHost =>
  ({ ...b, marketing: MKT_INITIAL });
export const as = (b: Bits, s: MktHost): MktHost => ({ ...s, ...b });
export const go = (s: MktHost, a: MktAction): MktHost => reduceMkt(s, a);

export const campIn = (o: Partial<Record<string, unknown>> = {}) => ({
  id: "", name: "Autumn note", nameAr: "", channel: "email" as const,
  platform: "" as const, subject: "Hello", body: "Hi {first_name}",
  bodyAr: "", templateId: "", segmentId: "seg-s4", formId: "",
  utmSource: "news", utmMedium: "email", utmCampaign: "autumn-note",
  landing: "", note: "", ...o });

/** A waiting campaign made by the owner (camp-0001). */
export function waiting(b = EXEC, o = {}): MktHost {
  let s = go(host(b), { type: "mkt-campaign-save", ...base,
    campaign: campIn(o) });
  s = go(s, { type: "mkt-campaign-submit", id: "camp-0001", ...base });
  return s;
}

export const signedOff = (): MktHost => go(as(MGR, waiting()),
  { type: "mkt-campaign-signoff", id: "camp-0001", by: BOSS, on: TODAY });

export const personIn = (name: string, email: string, phone = "",
  ce = true, cm = false) => ({ name, email, phone, company: "",
  consentEmail: ce, consentMessage: cm });
