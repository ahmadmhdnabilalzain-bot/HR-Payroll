import { activeWorkforce } from "./workforce";

/**
 * Seeds for the labour module (site crews and trades), FICTIONAL. They
 * belong to the contractor workforce only (the demo's small company with
 * crews on site): any other workforce gets empty lists, so no other
 * company carries crew data even if a tenant switched the module on.
 * People are named by staff id, slot for slot as in
 * workforce-construction.ts; names, papers and sites are read from the
 * app's own records, never copied here. No pay is held in this file.
 */
export interface Trade {
  id: string;
  name: string;
  /** One line on what the trade covers, as the company words it. */
  note: string;
}

export interface CrewSeed {
  id: string;
  name: string;
  /** Where the crew works, in the company's own words. */
  site: string;
  leadId: string;
  /** Workers in the crew, not counting the lead. */
  memberIds: readonly string[];
  note: string;
}

export interface LabourSeed {
  crews: readonly CrewSeed[];
  trades: readonly Trade[];
  /** Staff id to trade id, for the people who hold a trade. */
  personTrades: Readonly<Record<string, string>>;
}

export const TRADES: readonly Trade[] = [
  { id: "carpenter", name: "Carpenter",
    note: "Formwork, doors, frames and temporary works." },
  { id: "mason", name: "Mason",
    note: "Blockwork, plastering and finishes in masonry." },
  { id: "steel-fixer", name: "Steel fixer",
    note: "Cutting, bending and fixing reinforcement." },
  { id: "welder", name: "Welder",
    note: "Fabrication and fixing of steel sections." },
  { id: "plant-operator", name: "Plant operator",
    note: "Loaders, excavators and small cranes on the company's list." },
  { id: "rigger", name: "Rigger",
    note: "Slinging and signalling for lifts." },
  { id: "electrician", name: "Electrician",
    note: "Temporary power and first-fix cabling." },
  { id: "plumber", name: "Plumber",
    note: "Temporary water, drainage and pipework." },
];

const CREWS: readonly CrewSeed[] = [
  { id: "crew-yard", name: "Yard fabrication",
    site: "Industrial Area yard", leadId: "emp-019",
    memberIds: ["emp-007", "emp-008"],
    note: "Cuts, bends and welds for the project sites." },
  { id: "crew-dhaid", name: "Al Dhaid civil works",
    site: "Project site, Al Dhaid", leadId: "emp-004",
    memberIds: ["emp-009", "emp-010"],
    note: "Foundations and blockwork on the Al Dhaid site." },
  { id: "crew-plant", name: "Plant and lifting",
    site: "Industrial Area yard and sites", leadId: "emp-016",
    memberIds: ["emp-017", "emp-018"],
    note: "Moves plant between the yard and the sites." },
];

const PERSON_TRADES: Readonly<Record<string, string>> = {
  "emp-019": "steel-fixer", "emp-007": "steel-fixer",
  "emp-008": "welder", "emp-009": "mason", "emp-010": "carpenter",
  "emp-017": "plant-operator", "emp-018": "rigger",
};

const NONE: LabourSeed = { crews: [], trades: [], personTrades: {} };

/** The seeds for the active workforce: the contractor's, or none. */
export function labourSeed(): LabourSeed {
  return activeWorkforce().seed.id === "construction"
    ? { crews: CREWS, trades: TRADES, personTrades: PERSON_TRADES }
    : NONE;
}
