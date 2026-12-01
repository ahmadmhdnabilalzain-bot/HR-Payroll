import { contains, parseAddress, parseCidr } from "./cidr";

export interface AllowEntry {
  /** A range, `address/prefix`. */
  readonly cidr: string;
  readonly label: string;
}

export interface AllowList {
  readonly enabled: boolean;
  readonly entries: readonly AllowEntry[];
}

export interface AddressCheck {
  readonly allowed: boolean;
  /** The label of the first range that holds the address, if any. */
  readonly matchedLabel: string | null;
}

/**
 * Whether a request from `address` may pass. A disabled list lets
 * everything through. An enabled list refuses an address that cannot
 * be read, and an enabled list with no entries refuses everyone (the
 * save that makes it so is refused first, see wouldLockOut). An entry
 * that is not a valid range allows nothing.
 */
export function checkAddress(list: AllowList, address: string):
  AddressCheck {
  if (!list.enabled) return { allowed: true, matchedLabel: null };
  const at = parseAddress(address);
  if (at === null) return { allowed: false, matchedLabel: null };
  for (const entry of list.entries) {
    const range = parseCidr(entry.cidr);
    if (range !== null && contains(range, at)) {
      return { allowed: true, matchedLabel: entry.label };
    }
  }
  return { allowed: false, matchedLabel: null };
}

/**
 * True when saving this list would refuse the address of the person
 * saving it, so they could not sign in from where they are. Only an
 * enabled, non-empty list can do that: a disabled one lets everyone in.
 */
export function wouldLockOut(list: AllowList, actorAddress: string):
  boolean {
  if (!list.enabled || list.entries.length === 0) return false;
  return !checkAddress(list, actorAddress).allowed;
}
