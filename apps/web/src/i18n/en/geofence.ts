import type { EnNamespace } from "../types";

/** Work sites and the geofence: the clock-in check, the sites page, and
 * the attendance log's outside-the-site filter and override. */
export const geofence = {
  youAreAt: "You are at {site}.",
  placeAt: "At {site}",
  placeAway: "Away from site: add a reason",
  placeNone: "Site not read",
  whereAt: ", at {site}",
  youAreOutside: "You are outside {site}, {band} away.",
  bandUnder50: "less than 50 m",
  band50to200: "50 to 200 m",
  band200to500: "200 to 500 m",
  bandOver500: "more than 500 m",
  unreliable: "Your location is not accurate enough to place you at {site}.",
  noRead: "No location was read, so {site} cannot be checked.",
  refused: "Logging here is refused: you are not at {site}. Ask for a " +
    "correction to your day instead.",
  requestCorrection: "Request a correction",
  reasonLabel: "Why you are away from {site}",
  chooseReason: "Choose a reason",
  flagNote: "This will be flagged for HR.",
  demoLocation: "Demo location",
  demoInside: "Head office, inside the site",
  demoHq180: "Head office, 180 m outside",
  demoBranch: "Branch, inside the site",
  demoDenied: "Location not allowed (no reading)",
  privacy: "Your location is read once, at the moment you log arrival or " +
    "departure, and only the place result is kept. Coordinates are never " +
    "stored.",
  flagHr: "Flagged for HR",
  outsideWord: "outside {site}",
  countLine: "{total} events today: {outside} outside a site, {flagged} " +
    "flagged for HR, {noted} with an override note.",
  filterLabel: "Filter the attendance log",
  filterAll: "All events",
  filterOutside: "Outside the site",
  overrideButton: "Add an override note",
  overrideTitle: "HR override",
  overrideLede: "Say why this entry is kept. The note is written to the " +
    "audit trail with your name.",
  overrideLabel: "Override note",
  overrideSave: "Save the note",
  overrideShown: "Override by {by}: {note}",
  sitesTitle: "Work sites and geofence",
  sitesLede: "Where a clock-in is checked against a site, and what happens " +
    "when it falls outside. HR only.",
  stateTitle: "Status",
  sitesOn: "The geofence is on for this company.",
  sitesOff: "The geofence is off. Clock-ins are not checked against sites " +
    "until HR turns it on in Setup.",
  sitesHeading: "Sites",
  centre: "Centre {lat}, {lng}",
  radius: "Radius {metres} m",
  noRule: "No rule is set for this site.",
  appliesTo: "Applies to",
  ruleFor: "Rule for {site}",
  ruleBlock: "Refuse outside the site (when the company setting is on)",
  refuseNote: "Company setting. Off: an outside or unplaced clock-in is " +
    "recorded and flagged for HR review. On: it is refused with a plain " +
    "reason.",
  refuseOn: "Refusal outside the site: on (turn off)",
  refuseOff: "Refusal outside the site: off (turn on)",
  ruleReason: "Ask for a reason, then flag",
  ruleFlag: "Allow and flag for HR",
  peopleAll: "Everyone",
  peopleHq: "Head office staff",
  peopleBranch: "Branch staff",
  shiftsAll: "all shifts",
  shiftsDay: "day shift",
  shiftsLate: "late and night shifts",
  reviewTitle: "Outside clock-ins to review",
  reviewLede: "Clock-ins outside a work site for your team today. Each is " +
    "recorded and flagged. Mark it Looks right, or Query it.",
  reviewNone: "No outside clock-ins to review today.",
  looksRight: "Looks right",
  query: "Query",
} as const satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { geofence: typeof geofence }
}
