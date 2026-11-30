/** Messages for the helpdesk's error codes. */
export const helpdeskErrors = {
  HELPDESK_READ_ONLY: "Your seat can read the service desk but not " +
    "change it.",
  HELPDESK_MANAGER_ONLY: "Only a service desk manager can do that.",
  HELPDESK_AGENT_ONLY: "Only the people who work tickets can do that.",
  HELPDESK_STAFF_ONLY: "Your seat opens and sees staff requests only.",
  HELPDESK_NOT_FOUND: "That ticket, queue or policy was not found.",
  HELPDESK_TICKET_CLOSED: "This ticket is closed.",
  HELPDESK_BAD_TRANSITION: "The ticket cannot move to that status from " +
    "where it is.",
  HELPDESK_SURVEY_STATE: "This ticket has no open survey to answer.",
  HELPDESK_NO_QUEUE: "There is no queue for this kind of ticket yet.",
  HELPDESK_QUEUE_KIND: "That queue is for the other kind of ticket.",
  HELPDESK_NOT_MEMBER: "That person is not a member of the company or " +
    "of the queue.",
  HELPDESK_BAD_QUEUE: "A queue needs a name and a lead who is one of " +
    "its members.",
  HELPDESK_BAD_POLICY: "Choose an existing policy; each priority needs " +
    "a first response target and a longer resolution target.",
  HELPDESK_BAD_SETTINGS: "The desk must open before it closes.",
};
