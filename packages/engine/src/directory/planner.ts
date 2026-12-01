import { groupsOfSeat, seatOfGroups } from "./mapping";
import {
  DIR_ATTRIBUTES,
  SYNC_FIELDS,
  type DirAttrMap,
  type DirRecord,
  type DirWrite,
  type GroupSeatMap,
  type HrRecord,
  type SyncField,
  type SyncPlan,
  type WinnerMap,
} from "./types";

/**
 * The planner: HR against the directory, one preview. It proposes
 * creates (joiners with no account), updates (a field that differs and
 * has a winner), disables (leavers whose account is still on), and two
 * kinds of flag: an account disabled while HR has the person active,
 * and a directory account with no HR record. A flag is never applied,
 * and nothing is ever removed. The output holds identity fields only.
 */
export interface PlanInput {
  hr: readonly HrRecord[];
  directory: readonly DirRecord[];
  attrs: DirAttrMap;
  groupSeats: GroupSeatMap;
  winners: WinnerMap;
}

const byNumber = (a: { employeeNumber: string },
  b: { employeeNumber: string }): number =>
  a.employeeNumber < b.employeeNumber ? -1
    : a.employeeNumber > b.employeeNumber ? 1 : 0;

function hrFields(h: HrRecord): Record<SyncField, string> {
  return { name: h.name, email: h.email, department: h.department,
    jobTitle: h.jobTitle, managerNumber: h.managerNumber, seat: h.seat };
}

/** The directory's value for each field the mapping reads. A field the
 * mapping does not read is absent, so it is never compared. */
function dirFields(r: DirRecord, attrs: DirAttrMap,
  groupSeats: GroupSeatMap): Partial<Record<SyncField, string>> {
  const out: Partial<Record<SyncField, string>> = {};
  for (const a of DIR_ATTRIBUTES) {
    const f = attrs[a];
    if (f === null) continue;
    out[f] = a === "groups" ? seatOfGroups(r.groups, groupSeats)
      : r.values[a];
  }
  return out;
}

export function planSync(i: PlanInput): SyncPlan {
  const byNo = new Map(i.directory.map((r) => [r.employeeNumber, r]));
  const hrNos = new Set(i.hr.map((h) => h.employeeNumber));
  const create: SyncPlan["create"] = [];
  const update: SyncPlan["update"] = [];
  const disable: SyncPlan["disable"] = [];
  const conflicts: SyncPlan["conflicts"] = [];
  const flags: SyncPlan["flags"] = [];
  for (const h of [...i.hr].sort(byNumber)) {
    const no = h.employeeNumber;
    const d = byNo.get(no);
    if (h.status === "leaver") {
      if (d !== undefined && d.enabled) {
        disable.push({ employeeNumber: no, name: h.name });
      }
      continue;
    }
    if (d === undefined) {
      create.push({ employeeNumber: no, name: h.name,
        values: hrFields(h) });
      continue;
    }
    if (!d.enabled) {
      flags.push({ kind: "disabled-but-active", employeeNumber: no,
        name: h.name });
      continue;
    }
    const dv = dirFields(d, i.attrs, i.groupSeats);
    const hv = hrFields(h);
    for (const f of SYNC_FIELDS) {
      const value = dv[f];
      if (value === undefined || value === hv[f]) continue;
      const w = i.winners[f];
      if (w === "directory") {
        update.push({ employeeNumber: no, name: h.name, field: f,
          side: "hr", from: hv[f], to: value });
      } else if (w === "hr") {
        update.push({ employeeNumber: no, name: h.name, field: f,
          side: "directory", from: value, to: hv[f] });
      } else {
        conflicts.push({ employeeNumber: no, name: h.name, field: f,
          hr: hv[f], directory: value });
      }
    }
  }
  for (const r of [...i.directory].sort(byNumber)) {
    if (hrNos.has(r.employeeNumber)) continue;
    flags.push({ kind: "unmatched", employeeNumber: r.employeeNumber,
      name: r.values.displayName });
  }
  return { create, update, disable, conflicts, flags, counts: {
    create: create.length, update: update.length,
    disable: disable.length, conflicts: conflicts.length,
    flags: flags.length } };
}

/** The writes a signed-off preview would make: creates, then updates,
 * then disables. Conflicts and flags make no write. */
export function writesOfPlan(p: SyncPlan): DirWrite[] {
  return [
    ...p.create.map((c): DirWrite => ({ op: "create",
      employeeNumber: c.employeeNumber, values: c.values })),
    ...p.update.map((u): DirWrite => ({ op: "set", side: u.side,
      employeeNumber: u.employeeNumber, field: u.field, value: u.to })),
    ...p.disable.map((d): DirWrite => ({ op: "disable",
      employeeNumber: d.employeeNumber })),
  ];
}

function setDirField(r: DirRecord, f: SyncField, value: string,
  attrs: DirAttrMap, groupSeats: GroupSeatMap): DirRecord {
  const a = DIR_ATTRIBUTES.find((x) => attrs[x] === f);
  if (a === undefined) return r;
  if (a === "groups") {
    return { ...r, groups: groupsOfSeat(value, groupSeats) };
  }
  return { ...r, values: { ...r.values, [a]: value } };
}

function newRecord(no: string, values: Readonly<Record<SyncField, string>>,
  attrs: DirAttrMap, groupSeats: GroupSeatMap): DirRecord {
  const out = { displayName: "", mail: "", department: "", jobTitle: "",
    manager: "" };
  for (const a of ["displayName", "mail", "department", "jobTitle",
    "manager"] as const) {
    const f = attrs[a];
    if (f !== null) out[a] = values[f];
  }
  return { objectId: `dir-${no}`, employeeNumber: no, values: out,
    groups: groupsOfSeat(values.seat, groupSeats), enabled: true };
}

/** HR and the directory after a list of writes, replayed in order. A
 * write that has nothing to act on is skipped, so a replay is safe to
 * run twice. The base lists are never changed. */
export function replayWrites(hr: readonly HrRecord[],
  directory: readonly DirRecord[], writes: readonly DirWrite[],
  attrs: DirAttrMap, groupSeats: GroupSeatMap)
  : { hr: HrRecord[]; directory: DirRecord[] } {
  const hrMap = new Map(hr.map((h) => [h.employeeNumber, h]));
  const dirMap = new Map(directory.map((r) => [r.employeeNumber, r]));
  for (const w of writes) {
    if (w.op === "create") {
      if (!dirMap.has(w.employeeNumber)) {
        dirMap.set(w.employeeNumber, newRecord(w.employeeNumber,
          w.values, attrs, groupSeats));
      }
    } else if (w.op === "disable") {
      const r = dirMap.get(w.employeeNumber);
      if (r !== undefined) dirMap.set(w.employeeNumber,
        { ...r, enabled: false });
    } else if (w.side === "hr") {
      const h = hrMap.get(w.employeeNumber);
      if (h !== undefined) hrMap.set(w.employeeNumber,
        { ...h, [w.field]: w.value } as HrRecord);
    } else {
      const r = dirMap.get(w.employeeNumber);
      if (r !== undefined) dirMap.set(w.employeeNumber,
        setDirField(r, w.field, w.value, attrs, groupSeats));
    }
  }
  return { hr: [...hrMap.values()], directory: [...dirMap.values()] };
}
