/**
 * Sign-in network check (IP allow-list). IP_NOT_ALLOWED: the request
 * came from an address outside the company's list. The plain message
 * is IP_NOT_ALLOWED_MESSAGE in security-ip.ts.
 */
export const SECURITY_IP_ERROR_STATUS = {
  IP_NOT_ALLOWED: 403,
} as const;
