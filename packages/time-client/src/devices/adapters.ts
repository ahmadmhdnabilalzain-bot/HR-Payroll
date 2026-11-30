import { build, clockTime, isoDay, num } from "./fields";
import type { DeviceAdapter, PunchDirection } from "./types";

/**
 * Three fictional reader families and the app's own CSV, behind one
 * interface. Each family writes a different raw line; `parseLine`
 * turns it into a NormalPunch. Names and formats are invented for the
 * demo: no real vendor is named and no compatibility is claimed.
 */

const dir = (v: string | undefined, inWord: string, outWord: string)
  : PunchDirection | null | undefined => {
  const w = (v ?? "").trim().toUpperCase();
  if (w === "") return null;
  if (w === inWord) return "in";
  if (w === outWord) return "out";
  return undefined;
};

/** Northgate FacePoint (face): `NGF;device;badge;YYYYMMDD;HHMMSS;I|O`. */
export const NORTHGATE: DeviceAdapter = {
  id: "northgate", name: "Northgate FacePoint", kinds: ["face"],
  sample: ["NGF;NG-HQ-01;0017;20261027;074512;I",
    "NGF;NG-HQ-01;0017;20261027;163005;O"],
  looks: (l) => /^NGF;/i.test(l.trim()),
  parseLine(line) {
    const f = line.trim().split(";");
    if (f[0]?.toUpperCase() !== "NGF") return "format";
    if (f.length !== 6) return "fields";
    const d = f[3] ?? "";
    const t = f[4] ?? "";
    const day = /^\d{8}$/.test(d) ? isoDay(num(d.slice(0, 4)),
      num(d.slice(4, 6)), num(d.slice(6, 8))) : null;
    const time = /^\d{6}$/.test(t) ? clockTime(num(t.slice(0, 2)),
      num(t.slice(2, 4)), num(t.slice(4, 6))) : null;
    return build(f[1] ?? "", f[2] ?? "", day, time, dir(f[5], "I", "O"));
  },
};

const HALCYON_HEAD = /^terminal,user_id,date,time,event$/i;

/** Halcyon Print (fingerprint): CSV `terminal,user_id,DD/MM/YYYY,HH:MM,
 * CHECK-IN|CHECK-OUT`, with an optional header line. */
export const HALCYON: DeviceAdapter = {
  id: "halcyon", name: "Halcyon Print", kinds: ["fingerprint"],
  sample: ["terminal,user_id,date,time,event",
    "HP-AA-02,17,27/10/2026,07:58,CHECK-IN"],
  looks: (l) => HALCYON_HEAD.test(l.trim()) ||
    /,\d{2}\/\d{2}\/\d{4},\d{2}:\d{2},CHECK-(IN|OUT)$/i.test(l.trim()),
  parseLine(line) {
    if (HALCYON_HEAD.test(line.trim())) return null;
    const f = line.trim().split(",");
    if (f.length !== 5) return "fields";
    const d = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(f[2] ?? "");
    const t = /^(\d{2}):(\d{2})$/.exec(f[3] ?? "");
    const day = d === null ? null : isoDay(num(d[3]), num(d[2]), num(d[1]));
    const time = t === null ? null : clockTime(num(t[1]), num(t[2]));
    return build(f[0] ?? "", f[1] ?? "", day, time,
      dir(f[4], "CHECK-IN", "CHECK-OUT"));
  },
};

const ORBIT = new RegExp("^(\\d{4})-(\\d{2})-(\\d{2}) " +
  "(\\d{2}):(\\d{2}):(\\d{2}) RDR=(\\S+) CARD=(\\S+) DIR=(\\S+)$");

/** Orbit Card Reader (card): `YYYY-MM-DD HH:MM:SS RDR=device CARD=badge
 * DIR=0|1` (0 in, 1 out). */
export const ORBIT_CARD: DeviceAdapter = {
  id: "orbit", name: "Orbit Card Reader", kinds: ["card"],
  sample: ["2026-10-27 08:01:09 RDR=OR-WH-03 CARD=000017 DIR=0",
    "2026-10-27 17:02:44 RDR=OR-WH-03 CARD=000017 DIR=1"],
  looks: (l) => /\sRDR=\S+\sCARD=/i.test(l),
  parseLine(line) {
    const m = ORBIT.exec(line.trim().replace(/\s+/g, " "));
    if (m === null) return /RDR=/.test(line) ? "fields" : "format";
    const day = isoDay(num(m[1]), num(m[2]), num(m[3]));
    const time = clockTime(num(m[4]), num(m[5]), num(m[6]));
    return build(m[7] ?? "", m[8] ?? "", day, time, dir(m[9], "0", "1"));
  },
};

const CSV_HEAD = /^device(code)?,badge,(time|at|timestamp),direction$/i;

/** The app's own CSV (any kind, kiosks too): `device,badge,
 * YYYY-MM-DDTHH:MM[:SS],in|out|` with an optional header. */
export const STANDARD_CSV: DeviceAdapter = {
  id: "csv", name: "Standard CSV", kinds: ["face", "fingerprint",
    "kiosk", "card"],
  sample: ["device,badge,time,direction",
    "KS-LB-01,0017,2026-10-27T07:55,in"],
  looks: (l) => CSV_HEAD.test(l.trim()) ||
    /^[^,]+,[^,]+,\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(l.trim()),
  parseLine(line) {
    if (CSV_HEAD.test(line.trim())) return null;
    const f = line.trim().split(",");
    if (f.length !== 4) return "fields";
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/
      .exec(f[2]?.trim() ?? "");
    const day = m === null ? null : isoDay(num(m[1]), num(m[2]),
      num(m[3]));
    const time = m === null ? null : clockTime(num(m[4]), num(m[5]),
      m[6] === undefined ? 0 : num(m[6]));
    return build(f[0] ?? "", f[1] ?? "", day, time,
      dir(f[3], "IN", "OUT"));
  },
};

/** Every adapter, in the order the import screen lists them. */
export const ADAPTERS: readonly DeviceAdapter[] = [NORTHGATE, HALCYON,
  ORBIT_CARD, STANDARD_CSV];

export function adapterById(id: string): DeviceAdapter | null {
  return ADAPTERS.find((a) => a.id === id) ?? null;
}
