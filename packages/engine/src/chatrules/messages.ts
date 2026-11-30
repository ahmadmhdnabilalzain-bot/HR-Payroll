/** Wording for chat problem and activity codes. */
export const EN: Record<string, string> = {
  CHAT_EMPTY: "Type a message before sending.",
  CHAT_TOO_LONG:
    "Messages can be up to {max} characters; this one has {length}. " +
    "Split it in two.",
  CHAT_RETENTION_WHOLE:
    "Enter the number of days to keep messages, as a whole number.",
  CHAT_RETENTION_MIN: "Messages must be kept for at least {min} days.",
  CHAT_RETENTION_MAX:
    "Enter at most {max} days, or choose \"Keep always\".",
  CHAT_ACTIVE_NEVER: "Not active yet",
  CHAT_ACTIVE_NOW: "Active now",
  CHAT_ACTIVE_MINUTES: "Active {n} min ago",
  CHAT_ACTIVE_HOURS: "Active {n} h ago",
  CHAT_ACTIVE_DAYS: "Active {n} days ago",
};
