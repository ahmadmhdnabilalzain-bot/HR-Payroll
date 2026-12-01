import { type IpAllowListBody } from "@payroll/contract";
import { isValidCidr } from "./cidr";
import { wouldLockOut } from "./ip-allowlist";

export type IpSaveDecision =
  | { readonly ok: true }
  | {
    readonly ok: false;
    readonly code: "IP_LOCKOUT" | "IP_BAD_CIDR";
    readonly message: string;
  };

const BAD_CIDR: IpSaveDecision = {
  ok: false,
  code: "IP_BAD_CIDR",
  message: "One of the networks is not a valid range. Use the form " +
    "10.20.0.0/24 and check the host bits are zero.",
};

const LOCKOUT: IpSaveDecision = {
  ok: false,
  code: "IP_LOCKOUT",
  message: "This list would block your own address, so you could not " +
    "sign in again. Add the network you are on before you save.",
};

/**
 * Whether a save of the sign-in network list may go ahead. Every range
 * must parse, checked first: a bad range allows nothing, so a lock-out
 * check on it would be wrong. An enabled list that would refuse the
 * saving admin is refused too. An admin whose address cannot be read
 * is refused as well, since their access cannot be shown.
 */
export function validateIpSave(
  body: IpAllowListBody,
  actorAddress: string | null,
): IpSaveDecision {
  if (body.entries.some((e) => !isValidCidr(e.cidr))) return BAD_CIDR;
  if (!body.enabled || body.entries.length === 0) return { ok: true };
  if (actorAddress === null) return LOCKOUT;
  return wouldLockOut(body, actorAddress) ? LOCKOUT : { ok: true };
}
