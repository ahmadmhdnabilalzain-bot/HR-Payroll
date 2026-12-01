import { z } from "zod";

/**
 * IP allow-list for company sign-in. A range is written `address/prefix`
 * (10.20.0.0/24, 2001:db8::/32). This schema checks the shape only; the
 * server checks the full range (octets, groups, prefix, host bits) with
 * its own parser before it saves.
 */
export const IP_ALLOW_LIST_MAX_ENTRIES = 50;
export const IP_LABEL_MAX = 60;

export const IP_NOT_ALLOWED_MESSAGE =
  "Sign-in is only allowed from the company's networks. This address " +
  "is not on the list IT has set.";

const CIDR_SHAPE = /^[0-9A-Fa-f:.]{2,45}\/[0-9]{1,3}$/;

export const IpAllowListEntry = z.object({
  cidr: z.string().max(49).regex(CIDR_SHAPE, "Use the form 10.20.0.0/24"),
  label: z.string().min(1).max(IP_LABEL_MAX),
});
export type IpAllowListEntry = z.infer<typeof IpAllowListEntry>;

/** A switched-on list needs at least one range, or it locks everyone out. */
export const IpAllowListBody = z.object({
  enabled: z.boolean(),
  entries: z.array(IpAllowListEntry).max(IP_ALLOW_LIST_MAX_ENTRIES),
}).refine((b) => !b.enabled || b.entries.length > 0, {
  message: "Add at least one network before the list is switched on",
  path: ["entries"],
});
export type IpAllowListBody = z.infer<typeof IpAllowListBody>;

export const IpCheckRequest = z.object({
  address: z.string().min(1).max(45),
});
export type IpCheckRequest = z.infer<typeof IpCheckRequest>;

export const IpCheckResponse = z.object({
  allowed: z.boolean(),
  address: z.string(),
  matchedLabel: z.string().nullable(),
});
export type IpCheckResponse = z.infer<typeof IpCheckResponse>;
