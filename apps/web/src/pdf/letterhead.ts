/**
 * The one demo letterhead, shared by every PDF (all of it fictional).
 * The layout draws the mark, the name, the tagline and the address
 * block from here; nothing else holds these words.
 */
export const LETTERHEAD = {
  name: "Zarqan Demo Bank",
  tagline: "Human resources and payroll",
  address: ["Head office, Corniche Road West",
    "P.O. Box 0000, Abu Dhabi", "United Arab Emirates",
    "Tel +971 0 000 0000, a fictional company"],
  /** The foot of every page. */
  foot: "Fictional demo data",
} as const;
