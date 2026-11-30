import type { LayerInput } from "../src/merge";

/**
 * The sub-profile layers (UAE-012, WRK-011). They sit between the
 * small and medium company sector layer and the client's own patch.
 * Pure data: the modules that suit the sector, the words the screens
 * take, and STARTING values for rules the client sets for itself.
 *
 * Nothing here states a legal rule, and no value is an amount. Every
 * rule value is a starting value the client may change; the product
 * never says which value is required. Pay components carry a NAME
 * only: the client enters any figure itself. Extra vocabulary (words
 * the fixed word list has no key for) lives in module settings as
 * `term.<x>` with its Arabic form at `termAr.<x>`.
 */

/** Modules named by the other builds that are not registered yet.
 * They stay OUT of `config.modules` (a layer naming a module the
 * build does not ship is an error against the module list); a client
 * switches one on once it ships. */
export const OPTIONAL_MODULES_HOSPITALITY: readonly string[] =
  ["tempstaff", "peopleterms", "suspension", "docgaps", "dataimport",
    "intranet"];
export const OPTIONAL_MODULES_LOGISTICS: readonly string[] =
  ["peopleterms", "suspension", "docgaps", "dataimport", "intranet"];

export const SUB_HOSPITALITY: LayerInput = {
  name: "sub-profile",
  id: "sub-hospitality",
  version: "1",
  config: {
    sector: { subProfile: "hospitality" },
    words: { site: "outlet", sites: "outlets", staff: "service staff" },
    wordsAr: { site: "منفذ", sites: "منافذ", staff: "طاقم الخدمة" },
    modules: {
      shifts: { enabled: true, flags: {}, settings: {
        "startingValuesOnly": true,
        "patterns": "day,split,night",
        "rota.lengthDays": 7,
        "overtime.windows": "late-evening,weekend",
        "overtime.lateWindowStart": "22:00",
        "overtime.lateWindowEnd": "06:00",
        "payComponent.variable": "Service charge",
        "payComponentAr.variable": "رسوم الخدمة",
        "term.outlet": "outlet",
        "termAr.outlet": "منفذ",
        "term.shift": "shift",
        "termAr.shift": "وردية",
        "term.serviceStaff": "service staff",
        "termAr.serviceStaff": "طاقم الخدمة",
        "term.rota": "rota",
        "termAr.rota": "جدول المناوبات",
      } },
      fleet: { enabled: true, flags: {}, settings: {
        "startingValuesOnly": true,
        "term.vehicle": "vehicle",
        "termAr.vehicle": "مركبة",
      } },
    },
  },
};

export const SUB_LOGISTICS: LayerInput = {
  name: "sub-profile",
  id: "sub-logistics",
  version: "1",
  config: {
    sector: { subProfile: "logistics" },
    words: { site: "depot", sites: "depots", staff: "drivers" },
    wordsAr: { site: "مستودع", sites: "مستودعات", staff: "السائقون" },
    modules: {
      shifts: { enabled: true, flags: {}, settings: {
        "startingValuesOnly": true,
        "patterns": "day,night,rotating",
        "rota.lengthDays": 14,
        "overtime.windows": "night,weekend",
        "overtime.lateWindowStart": "21:00",
        "overtime.lateWindowEnd": "05:00",
        "payComponent.variable": "Per-delivery pay",
        "payComponentAr.variable": "أجر التسليم",
        "term.depot": "depot",
        "termAr.depot": "مستودع",
        "term.shift": "shift",
        "termAr.shift": "وردية",
        "term.driver": "driver",
        "termAr.driver": "سائق",
        "term.route": "route",
        "termAr.route": "مسار",
      } },
      fleet: { enabled: true, flags: {}, settings: {
        "startingValuesOnly": true,
        "payComponent.perTrip": "Per-trip pay",
        "payComponentAr.perTrip": "أجر الرحلة",
        "term.vehicle": "vehicle",
        "termAr.vehicle": "مركبة",
        "term.trip": "trip",
        "termAr.trip": "رحلة",
      } },
    },
  },
};

export const SUB_PROFILES_LAYERS: Readonly<Record<string, LayerInput>> = {
  "sub-hospitality@1": SUB_HOSPITALITY,
  "sub-logistics@1": SUB_LOGISTICS,
};
