import type {
  AskField,
  Audience,
  Chain,
  ChainStep,
  ItemOwner,
  Letterhead,
  Placeholder,
  RequestGroup,
  RequestTemplate,
  RequestTypeId,
  RequesterRecord,
  Segment,
  SignRole,
  SignStepRule,
  WhoSignsRow,
} from "@payroll/demo-data";

/**
 * Who signs what, the request catalogue's templates and the
 * requester's own record, as the screens read them. Built in
 * signing.ts, which only adapter.ts imports. Package shapes are
 * re-exported as types so screens never import the package.
 */
export type {
  AskField,
  Audience,
  Chain,
  ChainStep,
  ItemOwner,
  Letterhead,
  Placeholder,
  RequestGroup,
  RequestTemplate,
  RequestTypeId,
  RequesterRecord,
  Segment,
  SignRole,
  SignStepRule,
  WhoSignsRow,
};

export interface SigningData {
  asOf: string;
  /** The table as built (Setup edits sit in the store). */
  table: readonly WhoSignsRow[];
  /** Who owns the items that are not requests (the item pages). */
  owners: readonly ItemOwner[];
  roles: readonly SignRole[];
  roleText: Record<SignRole, string>;
  delegateOf: Record<SignRole, SignRole>;
  noPayRoles: readonly SignRole[];
  groupText: Record<RequestGroup, string>;
  fieldText: Record<AskField, string>;
  letterheadText: Record<Letterhead, string>;
  audienceText: Record<Audience, string>;
  placeholders: readonly Placeholder[];
  /** The seeded templates (the store adds edits and new ones). */
  templates: readonly RequestTemplate[];
  chain(type: RequestTypeId, subjectId: string,
    steps?: readonly SignStepRule[], amount?: bigint): Chain;
  chainText(c: Chain): string;
  checkSteps(type: RequestTypeId, steps: readonly SignStepRule[],
    showsPay: boolean): string | null;
  checkTemplate(t: Pick<RequestTemplate, "name" | "body" | "showsPay" |
    "signing">, steps?: readonly SignStepRule[]): string | null;
  record(employeeId: string): RequesterRecord;
  options(field: AskField, type: string): string[];
  values(r: RequesterRecord, choices: { purpose?: string;
    addressee?: string }, issuedOn: string)
    : Record<Exclude<Placeholder, "salary">, string>;
  paragraphs(body: string): Segment[][];
  addressee(choices: Partial<Record<AskField, string>>): string;
}
