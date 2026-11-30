import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  getProPortal,
  submitProInvoice,
  submitProQuotation,
} from "../pro/portal";
import {
  closeProCase,
  createProCase,
  createProLink,
  getProCase,
  listProCases,
  recordProPayment,
  revokeProLink,
} from "../pro/service";

/** The PRO share portal (24ae item 7, 24df). */
export function registerProRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "createProCase", createProCase);
  register(app, deps, "listProCases", listProCases);
  register(app, deps, "getProCase", getProCase);
  register(app, deps, "createProLink", createProLink);
  register(app, deps, "revokeProLink", revokeProLink);
  register(app, deps, "recordProPayment", recordProPayment);
  register(app, deps, "closeProCase", closeProCase);
  register(app, deps, "getProPortal", getProPortal);
  register(app, deps, "submitProQuotation", submitProQuotation);
  register(app, deps, "submitProInvoice", submitProInvoice);
}
