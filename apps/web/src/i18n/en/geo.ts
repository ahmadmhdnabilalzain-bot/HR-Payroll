/** Geofence rules for clock-in: the Setup switch and its words. */
export const geo = {
  title: "Geofence rules for clock-in",
  what: "When on, each clock-in is checked against the work sites. A " +
    "site may block it, ask for a reason, or flag it for HR.",
  defaultNote: "Off by default. While it is off, clock-in works as it " +
    "does now.",
  isOn: "Geofence rules are on.",
  isOff: "Geofence rules are off.",
  turnOn: "Turn on geofence rules",
  turnOff: "Turn off geofence rules",
  privacy: "Your location is read once, at the moment you log arrival or " +
    "departure, and only the place result is kept. Coordinates are never " +
    "stored.",
};

declare module "../types" {
  interface EnCatalogParts { geo: typeof geo }
}
