import type { EnNamespace } from "../types";

/** Setup: the company's salary file route (`#/setup/wps-route`). */
export const wpsroute = {
  title: "Salary file route",
  lede: "Whether a monthly salary file is made for each pay run. Your " +
    "company decides which route applies and keeps the evidence for it " +
    "with the company records.",
  current: "Current route",
  required: "Salary file required",
  excluded: "No salary file",
  unconfirmed: "Not confirmed yet",
  requiredHelp: "A salary file is made for each pay run, with its due " +
    "date and late alert shown.",
  excludedHelp: "No salary file is made and its dates are not shown. " +
    "Choose this only with written evidence kept with the company " +
    "records.",
  unconfirmedHelp: "The salary file is still made, with a note that the " +
    "route is not confirmed.",
  choose: "Choose the route",
  save: "Save route",
  same: "That is already the route.",
  saved: "Salary file route saved: {route}.",
  undone: "Salary file route put back: {route}.",
  reissue: "A file already made for a run is replaced by the next file " +
    "made for it.",
  notYours: "Only HR and the General manager change the route.",
  logTitle: "Changes",
  logNone: "No change yet. The route is the company's starting setting.",
  logLine: "{who} changed the route from {from} to {to} on {date}.",
  why: "Why this route",
  xTitle: "Salary file route",
  xSubject: "Whole company",
  xSummary: "The company's chosen route decides whether each pay run " +
    "makes a salary file.",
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
