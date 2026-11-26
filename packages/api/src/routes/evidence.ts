import type { AppDeps } from "../deps";
import {
  addEvidence,
  downloadEvidence,
  listEvidence,
} from "../evidence/locker";
import { downloadPack, generatePack, listPacks } from "../evidence/pack";
import { confirmItem, getReadiness } from "../evidence/readiness-facts";
import { register, type App } from "../http/context";

export function registerEvidenceRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "listEvidence", listEvidence);
  register(app, deps, "addEvidence", addEvidence);
  register(app, deps, "downloadEvidence", downloadEvidence);
  register(app, deps, "getAuditReadiness", getReadiness);
  register(app, deps, "confirmReadinessItem", confirmItem);
  register(app, deps, "generateInspectionPack", generatePack);
  register(app, deps, "listInspectionPacks", listPacks);
  register(app, deps, "downloadInspectionPack", downloadPack);
}
