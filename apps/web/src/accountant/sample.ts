import { addDays } from "../okr/dates";

/** The demo's letter from the accountant's firm (fictional). */
export const SAMPLE = { name: "Rana Haddad",
  firm: "Haddad and Partners (demo)",
  email: "rana@haddad-partners.example" };

/** The sample window runs 60 days from the demo's today. */
export const sampleEnd = (today: string): string => addDays(today, 60);
