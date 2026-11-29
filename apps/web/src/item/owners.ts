import type { DemoData } from "../demo/data/types";
import type { RequestTypeId, SignRole }
  from "../demo/data/signing-types";

/**
 * The responsibility table of an item page: who acts on it, who is
 * kept informed and how long it should take. It reads the one table
 * the request catalogue keeps (`data.signing.table` for requests,
 * `data.signing.owners` for everything else), so an expired visa is
 * HR's and the General manager is only kept informed.
 */

export interface OwnerSpec {
  /** The table row it came from (an `ITEM_OWNERS.item` or a request
   * type), or null when the default was used. */
  key: string | null;
  owner: SignRole;
  informed: SignRole[];
  slaDays: number | null;
}

/** HR runs anything the table does not name; the GM is told. */
export const DEFAULT_OWNER: Omit<OwnerSpec, "key"> = { owner: "hr",
  informed: ["gm"], slaDays: null };

/** The row for a key: an item key first, then a request type. */
export function ownerSpec(d: DemoData, key: string | null): OwnerSpec {
  if (key === null) return { key, ...DEFAULT_OWNER };
  const item = d.signing.owners.find((x) => x.item === key);
  if (item !== undefined) {
    return { key, owner: item.owner, informed: [...item.informed],
      slaDays: item.slaDays };
  }
  const row = d.signing.table.find((x) => x.type === (key as
    RequestTypeId));
  return row === undefined ? { key: null, ...DEFAULT_OWNER }
    : { key, owner: row.owner, informed: [...row.informed],
      slaDays: row.slaDays };
}

/** The Expiry kinds and the table row each belongs to. */
const EXPIRY_KEY: Record<string, string> = {
  "residence-visa": "visa-expiry", "labour-card": "visa-expiry",
  "emirates-id": "emirates-id-expiry", passport: "passport-expiry",
  "medical-insurance": "insurance-expiry",
  "vehicle-registration": "vehicle-papers",
  "vehicle-insurance": "vehicle-papers",
};

export const expiryKey = (kind: string): string | null =>
  EXPIRY_KEY[kind] ?? null;

/**
 * The person who holds a role for this item, or null when the role
 * has no one named in the demo (a deputy, an IT officer).
 */
export function holderOf(d: DemoData, role: SignRole,
  personId: string | null): string | null {
  const p = d.people.personas();
  switch (role) {
    case "hr": return p.hrId;
    case "hr-officer": return d.papers.queueOwnerId;
    case "gm": return p.gmId;
    case "it": return p.itId;
    case "line-manager": {
      const who = personId === null ? null : d.people.person(personId);
      return who?.approverId ?? p.managerId;
    }
    default: return null;
  }
}

/** The role a person holds in the table, for the viewer's own role. */
export const ROLE_OF_VIEWER: Record<string, SignRole> = { hr: "hr",
  gm: "gm", it: "it", manager: "line-manager" };

/**
 * What the viewer sees of the owner: they act on it, they are kept
 * informed ("HR is handling"), or it is somebody else's.
 */
export type Stake = "acts" | "informed" | "other";

export function stakeOf(spec: OwnerSpec, role: string, ownerId: string |
  null, meId: string): Stake {
  if (ownerId !== null && ownerId === meId) return "acts";
  const mine = ROLE_OF_VIEWER[role];
  if (mine === undefined) return "other";
  if (spec.owner === mine) return "acts";
  return spec.informed.includes(mine) ? "informed" : "other";
}
