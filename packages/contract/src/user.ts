import { z } from "zod";
import { Email, Id, Name, Timestamp } from "./primitives";
import { Role } from "./roles";

export const User = z.object({
  id: Id,
  email: Email,
  displayName: Name,
  mfaEnrolled: z.boolean(),
});
export type User = z.infer<typeof User>;

export const Membership = z.object({
  companyId: Id,
  companyName: Name,
  role: Role,
  employeeId: Id.nullable(),
});
export type Membership = z.infer<typeof Membership>;

export const LoginRequest = z.object({
  email: Email,
  password: z.string().min(1).max(200),
  totp: z.string().regex(/^\d{6}$/).optional(),
});
export type LoginRequest = z.infer<typeof LoginRequest>;

export const LoginResponse = z.object({
  token: z.string(),
  expiresAt: Timestamp,
  user: User,
  memberships: z.array(Membership),
});
export type LoginResponse = z.infer<typeof LoginResponse>;

export const Me = z.object({
  user: User,
  memberships: z.array(Membership),
  session: z.object({ mfa: z.boolean(), expiresAt: Timestamp }),
});
export type Me = z.infer<typeof Me>;

export const InviteRequest = z.object({
  email: Email,
  role: Role,
  employeeId: Id.optional(),
});
export type InviteRequest = z.infer<typeof InviteRequest>;

export const InviteResponse = z.object({
  setupToken: z.string(),
  expiresAt: Timestamp,
});
export type InviteResponse = z.infer<typeof InviteResponse>;

export const AcceptInviteRequest = z.object({
  setupToken: z.string().min(1).max(200),
  password: z.string().min(12).max(200),
  displayName: Name,
});
export type AcceptInviteRequest = z.infer<typeof AcceptInviteRequest>;

export const MfaEnrolResponse = z.object({
  secret: z.string(),
  otpauthUrl: z.string(),
});
export type MfaEnrolResponse = z.infer<typeof MfaEnrolResponse>;

/** Enrolment needs the current password (a stolen token is not enough). */
export const MfaEnrolRequest = z.object({
  password: z.string().min(1).max(200),
});
export type MfaEnrolRequest = z.infer<typeof MfaEnrolRequest>;

/**
 * Confirming needs the password too. It does not make the current
 * session an MFA session: sign in again with a code for that.
 */
export const MfaConfirmRequest = z.object({
  code: z.string().regex(/^\d{6}$/),
  password: z.string().min(1).max(200),
});
export type MfaConfirmRequest = z.infer<typeof MfaConfirmRequest>;

/**
 * `POST /v1/auth/mfa/step-up`: a fresh code on the signed-in session.
 * It makes this session an MFA session, with the time of the code, for
 * the routes that ask for a recent one (MFA_RECENT_REQUIRED).
 */
export const MfaStepUpRequest = z.object({
  code: z.string().regex(/^\d{6}$/),
});
export type MfaStepUpRequest = z.infer<typeof MfaStepUpRequest>;

/** `POST /v1/auth/password`: change it, knowing the current one. */
export const PasswordChange = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12).max(200),
});
export type PasswordChange = z.infer<typeof PasswordChange>;

/**
 * `POST /v1/auth/sessions/revoke-all` and `POST /v1/auth/mfa/recovery-
 * codes`: a sensitive account step that asks for the password again.
 */
export const PasswordConfirm = z.object({
  password: z.string().min(1).max(200),
});
export type PasswordConfirm = z.infer<typeof PasswordConfirm>;

/** `POST /v1/auth/password-reset`: always answered the same way. */
export const PasswordResetRequest = z.object({ email: Email });
export type PasswordResetRequest = z.infer<typeof PasswordResetRequest>;

/** `POST /v1/auth/password-reset/confirm`: the emailed token. */
export const PasswordResetConfirm = z.object({
  token: z.string().min(16).max(200),
  newPassword: z.string().min(12).max(200),
});
export type PasswordResetConfirm = z.infer<typeof PasswordResetConfirm>;

/** One-time codes for the second step, shown once (eight of them). */
export const RecoveryCodes = z.object({
  codes: z.array(z.string().min(8).max(20)).length(8),
});
export type RecoveryCodes = z.infer<typeof RecoveryCodes>;

/**
 * `POST /v1/auth/mfa/recover`: lost the authenticator. The password
 * and one unused recovery code take the second step off the account;
 * it must be set up again.
 */
export const MfaRecoverRequest = z.object({
  password: z.string().min(1).max(200),
  recoveryCode: z.string().min(8).max(24),
});
export type MfaRecoverRequest = z.infer<typeof MfaRecoverRequest>;

/** `PATCH /v1/users/{id}` (id is the user id): owner only, MFA. */
export const RoleChange = z.object({ role: Role });
export type RoleChange = z.infer<typeof RoleChange>;

/** A member of the company, as `GET /v1/users` lists it. */
export const CompanyUser = z.object({
  userId: Id,
  email: Email,
  displayName: Name,
  role: Role,
  employeeId: Id.nullable(),
  mfaEnrolled: z.boolean(),
});
export type CompanyUser = z.infer<typeof CompanyUser>;
