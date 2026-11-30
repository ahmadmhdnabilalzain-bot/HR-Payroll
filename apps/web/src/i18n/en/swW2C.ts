/** Arabic sweep: texts of the wave-2 merge (swW2C). */
export const swW2C = {
  flCarsN: {
    one: "{count} car",
    other: "{count} cars",
  },
  fmNoFines: "No fines",
  fmFinesN: {
    one: "{count} fine",
    other: "{count} fines",
  },
  fmEmptyT: "No traffic fines",
  fmEmptyWhy: "None fell while you held a company car.",
  itReqN: {
    one: "{count} request",
    other: "{count} requests",
  },
  ciDueN: "{count} due",
  ciUpToDate: "Up to date",
  dashAsAt: "As at {day}",
  depOpenAll: "Open to all staff",
  ovOpen: "Open",
  ovClosed: "Closed",
  perReadOnly: "Read only",
  opsFromMeeting: "From a meeting",
  opsNoSchedule: "No schedule",
};

declare module "../types" {
  interface EnCatalogParts { swW2C: typeof swW2C }
}
