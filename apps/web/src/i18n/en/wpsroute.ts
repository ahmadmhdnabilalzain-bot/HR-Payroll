import type { EnNamespace } from "../types";

/** Setup: the company's {salaryFile} route (`#/setup/wps-route`). */
export const wpsroute = {
  title: "{SalaryFile} route",
  lede: "Whether a monthly {salaryFile} is made for each pay run. Your " +
    "company decides which route applies and keeps the evidence for it " +
    "with the company records.",
  current: "Current route",
  required: "{SalaryFile} required",
  excluded: "{SalaryFile} not made",
  unconfirmed: "Not confirmed yet",
  requiredHelp: "A {salaryFile} is made for each pay run, with its due " +
    "date and late alert shown.",
  excludedHelp: "The {salaryFile} is not made and its dates are not shown. " +
    "Choose this only with written evidence kept with the company " +
    "records.",
  unconfirmedHelp: "The {salaryFile} is still made, with a note that the " +
    "route is not confirmed.",
  choose: "Choose the route",
  save: "Save route",
  same: "That is already the route.",
  saved: "{SalaryFile} route saved: {route}.",
  undone: "{SalaryFile} route put back: {route}.",
  reissue: "A file already made for a run is replaced by the next file " +
    "made for it.",
  notYours: "Only HR and the General manager change the route.",
  logTitle: "Changes",
  logNone: "No change yet. The route is the company's starting setting.",
  logLine: "{who} changed the route from {from} to {to} on {date}.",
  why: "Why this route",
  xTitle: "{SalaryFile} route",
  xSubject: "Whole company",
  xSummary: "The company's chosen route decides whether each pay run " +
    "makes a {salaryFile}.",
  xResult: "Route",
  xChosen: "Route chosen",
  xFrom: "Setup",
  xPeople: "People in this month's file",
  xPeopleN: "{n} people",
  xPeopleFrom: "October pay run",
  xRule: "The company chooses the route and keeps its own evidence.",
  xStepNow: "Route now: {route}",
  xStepFile: "File made for each pay run: {file}",
  xYes: "yes",
  xNo: "no",
  xNot: "Whether the route applies to the company is not decided here.",
  xScope: "A company setting",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { wpsroute: typeof wpsroute }
}
