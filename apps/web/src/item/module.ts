import { defineModule } from "../kernel/define";
import { anomaly, approvalKind, decision, payIssue } from "./resolve-pay";
import {
  expiry,
  govLetter,
  hiringRequest,
  letter,
  request,
} from "./resolve-people";
import { notification, task } from "./resolve-work";
import { documentOf } from "./resolve-document";
import { otherPayment, runStep } from "./resolve-payflow";

declare module "../demo/state" {
  interface SectionMap { item: true }
}
declare module "./href" {
  interface ItemKindMap { "pay-issue": true }
  interface ItemKindMap { decision: true }
  interface ItemKindMap { expiry: true }
  interface ItemKindMap { request: true }
  interface ItemKindMap { letter: true }
  interface ItemKindMap { task: true }
  interface ItemKindMap { notification: true }
  interface ItemKindMap { "gov-letter": true }
  interface ItemKindMap { anomaly: true }
  interface ItemKindMap { "hiring-request": true }
  interface ItemKindMap { leave: true }
  interface ItemKindMap { expense: true }
  interface ItemKindMap { overtime: true }
  interface ItemKindMap { document: true }
  interface ItemKindMap { "run-step": true }
  interface ItemKindMap { "other-payment": true }
}

export default defineModule({
  id: "item",
  sections: ["item"],
  itemKinds: [
    "pay-issue",
    "decision",
    "expiry",
    "request",
    "letter",
    "task",
    "notification",
    "gov-letter",
    "anomaly",
    "hiring-request",
    "leave",
    "expense",
    "overtime",
    "document",
    "run-step",
    "other-payment",
  ],
  resolvers: () => ({
    "pay-issue": payIssue,
    decision: decision,
    expiry: expiry,
    request: request,
    letter: letter,
    task: task,
    notification: notification,
    "gov-letter": govLetter,
    anomaly: anomaly,
    "hiring-request": hiringRequest,
    leave: approvalKind("leave", "leave"),
    expense: approvalKind("expense", "expense"),
    overtime: approvalKind("overtime", "overtime"),
    document: documentOf,
    "run-step": runStep,
    "other-payment": otherPayment,
  }),
});
