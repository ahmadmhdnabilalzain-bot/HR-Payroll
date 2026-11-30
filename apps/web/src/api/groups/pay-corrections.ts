import {
  fromWirePayCorrection,
  toWirePayCorrectionCreate,
  type AppPayCorrection,
  type AppPayCorrectionCreate,
  type PayCorrectionStatus,
  type WirePayCorrection,
} from "../contract";
import type { ApiById, ApiCall, ApiItems } from "../call-types";
import type { Handler } from "../mock/context";
import { PAY_CORRECTION_ANSWERS as A } from
  "../mock/handlers-pay-corrections";

/**
 * The pay-run correction routes (spec 7a), as a route group in a file of
 * its own. A correction is its own record: the run, its snapshot and its
 * sign-off are never changed. Owner and HR only; the sign-off walks the
 * run's chain (a different person at each step, a recent MFA code on the
 * last). Offline, the mock answers from `handlers-pay-corrections.ts`.
 */
export interface PayCorrectionsClient {
  listPayCorrections(runId: string, status?: PayCorrectionStatus):
    Promise<AppPayCorrection[]>;
  createPayCorrection(runId: string, body: AppPayCorrectionCreate):
    Promise<AppPayCorrection>;
  getPayCorrection(id: string): Promise<AppPayCorrection>;
  signOffPayCorrection(id: string): Promise<AppPayCorrection>;
  declinePayCorrection(id: string): Promise<AppPayCorrection>;
  voidPayCorrection(id: string): Promise<AppPayCorrection>;
}

export type PayCorrectionMethod = keyof PayCorrectionsClient;

export const PAY_CORRECTION_ROUTES:
  Readonly<Record<PayCorrectionMethod, string>> = {
    listPayCorrections: "listPayCorrections",
    createPayCorrection: "createPayCorrection",
    getPayCorrection: "getPayCorrection",
    signOffPayCorrection: "signOffPayCorrection",
    declinePayCorrection: "declinePayCorrection",
    voidPayCorrection: "voidPayCorrection",
  };

export function payCorrectionMethods(call: ApiCall, items: ApiItems,
  byId: ApiById): PayCorrectionsClient {
  const one = async (m: PayCorrectionMethod, req: ReturnType<ApiById>) =>
    fromWirePayCorrection(await call<WirePayCorrection>(m, req));
  return {
    listPayCorrections: async (runId, status) =>
      (await items<WirePayCorrection>("listPayCorrections", {
        ...byId(runId), query: status === undefined ? {} : { status } }))
        .map(fromWirePayCorrection),
    createPayCorrection: (runId, body) => one("createPayCorrection",
      { ...byId(runId), body: toWirePayCorrectionCreate(body) }),
    getPayCorrection: (id) => one("getPayCorrection", byId(id)),
    signOffPayCorrection: (id) => one("signOffPayCorrection", byId(id)),
    declinePayCorrection: (id) => one("declinePayCorrection", byId(id)),
    voidPayCorrection: (id) => one("voidPayCorrection", byId(id)),
  };
}

export const PAY_CORRECTION_HANDLERS:
  Readonly<Record<PayCorrectionMethod, Handler>> = {
    listPayCorrections: A.list,
    createPayCorrection: A.create,
    getPayCorrection: A.get,
    signOffPayCorrection: A.signOff,
    declinePayCorrection: A.decline,
    voidPayCorrection: A.voidIt,
  };
