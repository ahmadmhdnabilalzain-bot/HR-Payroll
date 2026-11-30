import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";

/**
 * What a signed-off pay correction needs from other modules (spec 7a),
 * behind a small interface so this module does not depend on them.
 *
 * Money owed to a person becomes a rectification Other payment. The
 * Other payments service (otherpay/create.ts, `createRectification`) is
 * built apart; until the integrator wires it with `setCorrectionPorts`,
 * the default records the effect as 'pending rectification' and
 * creates nothing.
 */
export interface RectificationRequest {
  correctionId: string;
  payRunId: string;
  employeeId: string;
  /** Positive, in fils. */
  amountFils: bigint;
  /** The correction's reason, as the person wrote it. */
  reason: string;
  /** The person who signed the correction off. */
  by: string;
  /**
   * The correction's preparer: signs step 1 of the payment's chain, so
   * the later sign-offs fall to other people (a sole owner who signed
   * the correction last is never made the preparer).
   */
  preparedBy: string;
}

export interface RectificationResult {
  /** `created`: an Other payment exists; `pending`: nothing yet. */
  status: "created" | "pending";
  /** The Other payment's id, when created. */
  reference: string | null;
}

export interface CorrectionPorts {
  rectify(tx: Db, deps: HandlerDeps, companyId: string,
    req: RectificationRequest): Promise<RectificationResult>;
}

/** Records 'pending rectification': no Other payment is made. */
export const PENDING_PORTS: CorrectionPorts = {
  rectify: () => Promise.resolve({ status: "pending", reference: null }),
};

let current: CorrectionPorts = PENDING_PORTS;

/** The wiring point: the integrator passes the Other payments adapter. */
export function setCorrectionPorts(p: CorrectionPorts): void {
  current = p;
}

export const correctionPorts = (): CorrectionPorts => current;
