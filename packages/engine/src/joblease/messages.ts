/** Wording for job log and schedule codes. Keys are stable codes. */
export const EN: Record<string, string> = {
  SCHEDULE_DAILY: "Daily at {time}",
  SCHEDULE_HOURLY: "Every hour",
  SCHEDULE_HOURS: "Every {hours} hours",
  SCHEDULE_MINUTES: "Every {minutes} minutes",
  JOB_LEASE_LOST:
    "The lease on {jobKey} was lost while it was still working.",
  JOB_LEASE_RENEW_FAILED:
    "The lease on {jobKey} could not be renewed: {error}",
  JOB_LEASE_RELEASE_FAILED:
    "The lease on {jobKey} could not be released: {error}",
};
