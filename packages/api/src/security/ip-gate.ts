import { IP_NOT_ALLOWED_MESSAGE } from "@payroll/contract";
import { checkAddress, type AllowList } from "./ip-allowlist";

export type IpGateDecision =
  | { readonly allowed: true }
  | {
    readonly allowed: false;
    readonly code: "IP_NOT_ALLOWED";
    readonly message: string;
  };

const REFUSED: IpGateDecision = {
  allowed: false,
  code: "IP_NOT_ALLOWED",
  message: IP_NOT_ALLOWED_MESSAGE,
};

/**
 * Whether a request from `address` may pass the sign-in network check.
 * A disabled list allows everything, including an unknown address. An
 * enabled list refuses an address that is null or cannot be read, and
 * any address outside every range. The refusal names no range, so a
 * caller cannot learn what the list holds.
 */
export function ipGateDecision(
  settings: AllowList,
  address: string | null,
): IpGateDecision {
  if (!settings.enabled) return { allowed: true };
  if (address === null) return REFUSED;
  return checkAddress(settings, address).allowed
    ? { allowed: true }
    : REFUSED;
}
