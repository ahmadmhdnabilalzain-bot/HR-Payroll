import { DIR_DEFAULT_GROUP_SEATS, groupsOfSeat } from "./mapping";
import type {
  DirConnectorId,
  DirRecord,
  DirWrite,
  DirWriteResult,
  HrRecord,
} from "./types";

/**
 * The one directory interface, and its two Demo connectors. A Demo
 * connector never reaches a real directory: it produces fictional
 * traffic from a seeded hash of the staff number, so the same HR data
 * always gives the same directory. Writes are simulated and counted.
 */
export interface DirConnectorDescription {
  id: DirConnectorId;
  /** The exact label on screen. */
  label: string;
  /** True: the connector is a Demo connector and reaches nothing. */
  demo: true;
}

export interface DirectoryConnector {
  describe(): DirConnectorDescription;
  /** The accounts the directory holds for these HR people, before any
   * write in the run log. Deterministic: the same input, the same list. */
  list(hr: readonly HrRecord[]): DirRecord[];
  /** Counts the writes as a simulated transport would. Sends nothing. */
  write(writes: readonly DirWrite[]): DirWriteResult;
}

interface ConnectorSpec {
  label: string;
  seed: string;
  /** Accounts the directory holds with no HR record (flagged, kept). */
  extra: readonly DirRecord[];
}

const SPECS: Record<DirConnectorId, ConnectorSpec> = {
  "directory-a": {
    label: "Directory A (Demo connector)",
    seed: "A",
    extra: [{ objectId: "dir-a-contractor-0901",
      employeeNumber: "ZDB-C0901",
      values: { displayName: "Contractor Demo", mail:
        "contractor.demo@zarqan-demo.example", department: "",
        jobTitle: "Contractor", manager: "" }, groups: [],
      enabled: true }],
  },
  "directory-b": {
    label: "Directory B (Demo connector)",
    seed: "B",
    extra: [],
  },
};

/** A fraction in [0, 1) from a key: FNV-1a, no randomness. */
function pct(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h % 10000) / 10000;
}

function accountFor(seed: string, h: HrRecord): DirRecord | null {
  const key = (salt: string): number =>
    pct(`${seed}|${h.employeeNumber}|${salt}`);
  const groups = groupsOfSeat(h.seat, DIR_DEFAULT_GROUP_SEATS);
  if (h.status === "leaver") {
    return { objectId: `dir-${seed}-${h.employeeNumber}`,
      employeeNumber: h.employeeNumber,
      values: { displayName: h.name, mail: h.email,
        department: h.department, jobTitle: h.jobTitle,
        manager: h.managerNumber },
      groups, enabled: key("off") >= 0.4 };
  }
  // A joiner with no account yet: the planner proposes a create.
  if (key("missing") < 0.06) return null;
  const local = h.email.split("@")[0] ?? "";
  const manager = key("manager") < 0.05
    ? (h.managerNumber === "ZDB-0001" ? "ZDB-0002" : "ZDB-0001")
    : h.managerNumber;
  const extra = key("pilot") < 0.1 ? ["zarqan-grp-pilot"] : [];
  return { objectId: `dir-${seed}-${h.employeeNumber}`,
    employeeNumber: h.employeeNumber,
    values: { displayName: h.name,
      mail: key("mail") < 0.1 ? `${local}.alt@zarqan-demo.example`
        : h.email,
      department: h.department,
      jobTitle: key("title") < 0.12 ? `${h.jobTitle} (acting)`
        : h.jobTitle,
      manager },
    groups: [...groups, ...extra].sort(),
    enabled: key("disabled") >= 0.05 };
}

function demoConnector(id: DirConnectorId): DirectoryConnector {
  const spec = SPECS[id];
  return {
    describe: () => ({ id, label: spec.label, demo: true }),
    list: (hr) => {
      const out: DirRecord[] = [];
      for (const h of [...hr].sort((a, b) =>
        a.employeeNumber < b.employeeNumber ? -1 : 1)) {
        const r = accountFor(spec.seed, h);
        if (r !== null) out.push(r);
      }
      return [...out, ...spec.extra];
    },
    write: (writes) => {
      const r: DirWriteResult = { simulated: true, hr: 0, directory: 0,
        created: 0, disabled: 0 };
      for (const w of writes) {
        if (w.op === "create") r.created += 1;
        else if (w.op === "disable") r.disabled += 1;
        else if (w.side === "hr") r.hr += 1;
        else r.directory += 1;
      }
      return r;
    },
  };
}

/** The connector an id names. Both are Demo connectors. */
export const connectorOf = (id: DirConnectorId): DirectoryConnector =>
  demoConnector(id);

export const DIR_CONNECTOR_LABELS: Record<DirConnectorId, string> = {
  "directory-a": SPECS["directory-a"].label,
  "directory-b": SPECS["directory-b"].label,
};
