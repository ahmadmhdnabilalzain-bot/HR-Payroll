import { z } from "zod";
import { ROUTE_NOT_CONFIRMED } from "./company";
import { Id, Money, Timestamp } from "./primitives";

/** Carried by every SIF record. Never claim more than this. */
export const SIF_STATEMENT =
  "Layout matches two bank guides. Not confirmed by MOHRE or a bank test.";

/**
 * The statement of a file made for an `unconfirmed` route: the same
 * file, the same bytes, and the fragment that says nothing is known.
 */
export const SIF_STATEMENT_UNCONFIRMED =
  `${SIF_STATEMENT} ${ROUTE_NOT_CONFIRMED}`;

export const Finding = z.object({
  code: z.string(),
  severity: z.enum(["error", "warning"]),
  line: z.number().int(),
  field: z.number().int().nullable(),
  message: z.string(),
  value: z.string(),
});
export type Finding = z.infer<typeof Finding>;

export const SifFile = z.object({
  id: Id,
  payRunId: Id,
  fileName: z.string(),
  total: Money,
  createdAt: Timestamp,
  findings: z.array(Finding),
  errorCount: z.number().int().min(0),
  warningCount: z.number().int().min(0),
  statement: z.union([z.literal(SIF_STATEMENT),
    z.literal(SIF_STATEMENT_UNCONFIRMED)]),
  /**
   * Employees whose live bank details or labour id differ from the
   * approved run's. The file always uses the approved values.
   */
  bankChangedSinceApproval: z.array(Id).optional(),
  /**
   * The earlier file of the run this one replaced (a route change or a
   * signed-off account correction), else null. Absent from older servers.
   */
  supersedes: Id.nullable().optional(),
  /**
   * True when the file it replaced had been downloaded: two files of one
   * run may then both have reached the payer. Null when nothing was replaced.
   */
  supersedesWasDownloaded: z.boolean().nullable().optional(),
  /** The later file that replaced this one, else null. */
  supersededBy: Id.nullable().optional(),
  /**
   * People of the run left out of this file for want of a payment
   * account (a count, never a name or an account). Absent from older
   * servers.
   */
  heldLeftOut: z.number().int().min(0).optional(),
});
export type SifFile = z.infer<typeof SifFile>;

/** The SIF text itself (`text/plain`). */
export const SifText = z.string();

/**
 * Carried by every salary file of a tenant whose route is not
 * `required`. The layout is the sample one; the format of the payroll
 * bank is not built, so nothing here says a bank accepts the file.
 */
export const SALARY_FILE_STATEMENT =
  "Sample layout. Not confirmed by any bank test.";

/** A salary file under the neutral name: the SifFile with its statement. */
export const SalaryFile = SifFile.extend({
  statement: z.literal(SALARY_FILE_STATEMENT),
});
export type SalaryFile = z.infer<typeof SalaryFile>;

/** The salary file text itself (`text/plain`). */
export const SalaryText = z.string();
