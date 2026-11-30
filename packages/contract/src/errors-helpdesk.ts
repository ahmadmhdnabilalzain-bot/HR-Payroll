/**
 * The helpdesk: refusals. A refusal names a rule and never carries a
 * ticket's words, a name or an address. (MODULE_OFF is the module
 * switch's own code, defined with the other module refusals.)
 */
export const HELPDESK_ERROR_STATUS = {
  /** The seat is read only: it changes nothing. */
  HELPDESK_READ_ONLY: 403,
  /** Only a manager may do this (queues, policies, hours, audit). */
  HELPDESK_MANAGER_ONLY: 403,
  /** A requester does not work tickets or see internal notes. */
  HELPDESK_AGENT_ONLY: 403,
  /** This seat may open and see staff tickets only. */
  HELPDESK_STAFF_ONLY: 403,
  /** No such ticket, queue or policy, or one this seat may not see. */
  HELPDESK_NOT_FOUND: 404,
  HELPDESK_TICKET_CLOSED: 409,
  HELPDESK_BAD_TRANSITION: 409,
  HELPDESK_SURVEY_STATE: 409,
  /** No queue of the ticket's kind to route the ticket to. */
  HELPDESK_NO_QUEUE: 422,
  HELPDESK_QUEUE_KIND: 422,
  HELPDESK_NOT_MEMBER: 422,
  HELPDESK_BAD_QUEUE: 422,
  HELPDESK_BAD_POLICY: 422,
  HELPDESK_BAD_SETTINGS: 422,
} as const;
