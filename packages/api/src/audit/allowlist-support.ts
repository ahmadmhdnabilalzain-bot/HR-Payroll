import { SupportDecisionCode } from "@payroll/contract";

/**
 * Support seat request audit keys (security review, finding A): a route
 * id and a decision code, both fixed words. Never a seat holder's name
 * or email, and never a request body.
 */
type Check = (v: unknown) => boolean;

const ROUTE_ID = /^[a-zA-Z][a-zA-Z0-9]{0,63}$/;
const DECISIONS: readonly string[] = SupportDecisionCode.options;

export const SUPPORT_AUDIT_CHECKS: Record<string, Check> = {
  supportRoute: (v) => typeof v === "string" && ROUTE_ID.test(v),
  supportDecision: (v) => typeof v === "string" && DECISIONS.includes(v),
};
