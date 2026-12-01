/**
 * Sign-in network check (IP allow-list). IP_NOT_ALLOWED: the request
 * came from an address outside the company's list. The plain message
 * is IP_NOT_ALLOWED_MESSAGE in security-ip.ts. IP_LOCKOUT: a save
 * would block the saving admin's own address, so it is refused.
 */
export const SECURITY_IP_ERROR_STATUS = {
  IP_NOT_ALLOWED: 403,
  IP_LOCKOUT: 409,
} as const;
