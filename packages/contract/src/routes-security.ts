import {
  SmsCodeSendRequest,
  SmsCodeSendResponse,
  SmsCodeVerifyRequest,
  SmsCodeVerifyResponse,
  SmsSignInSettings,
} from "./security-sms";
import {
  IpAllowListBody,
  IpCheckRequest,
  IpCheckResponse,
} from "./security-ip";
import { SupportSeat, SupportSeatGrant } from "./security-support";
import {
  IpAllowListView,
  SecuritySeatParams,
  SignInPhoneBody,
  SignInPhoneParams,
  SignInPhoneView,
  SupportAccessLogList,
  SupportOpenRequest,
  SupportOpenResponse,
  SupportSeatList,
} from "./security-views";
import { ALL_ROLES, pub, ten, type RouteDef } from "./route-def";

const seat = { params: SecuritySeatParams };
/** Every signed-in member, the IT seat included: a person's own phone. */
const SELF_ROLES = [...ALL_ROLES, "it"] as const;

/**
 * Security controls (B1): the sign-in network list, the mobile-code
 * sign-in and support seats. Every switch is off until the company turns
 * it on. The two sign-in code routes are public because they run before a
 * session exists; they say nothing about whether an account exists.
 * UAE Pass has no route: it is a browser-side demo connector only.
 */
const IT_AND_OWNER_HR = ["owner", "hr", "it"] as const;

export const SECURITY_ROUTES: readonly RouteDef[] = [
  pub({ id: "sendSignInCode", method: "POST", path: "/v1/auth/sign-in-code",
    body: SmsCodeSendRequest, response: SmsCodeSendResponse }),
  pub({ id: "verifySignInCode", method: "POST",
    path: "/v1/auth/sign-in-code/verify", body: SmsCodeVerifyRequest,
    response: SmsCodeVerifyResponse }),
  ten(IT_AND_OWNER_HR, { id: "getIpAllowList", method: "GET",
    path: "/v1/security/ip-allow-list", response: IpAllowListView }),
  ten(["it"], { id: "putIpAllowList", method: "PUT",
    path: "/v1/security/ip-allow-list", body: IpAllowListBody,
    response: IpAllowListView }),
  ten(["it"], { id: "checkIpAllowList", method: "POST",
    path: "/v1/security/ip-allow-list/check", body: IpCheckRequest,
    response: IpCheckResponse }),
  ten(IT_AND_OWNER_HR, { id: "getSignInCodeSettings", method: "GET",
    path: "/v1/security/sign-in-code", response: SmsSignInSettings }),
  ten(["it"], { id: "putSignInCodeSettings", method: "PUT",
    path: "/v1/security/sign-in-code", body: SmsSignInSettings,
    response: SmsSignInSettings }),
  // IT proposes a number. It does not become the sign-in factor until the
  // account holder confirms it (the two routes below, from their session).
  ten(["it"], { id: "putSignInPhone", method: "PUT",
    path: "/v1/security/sign-in-phones/{id}", params: SignInPhoneParams,
    body: SignInPhoneBody, response: SignInPhoneView }),
  // IT clears a member's number: the code method is off for them until IT
  // proposes a number again and the account holder confirms it.
  ten(["it"], { id: "clearSignInPhone", method: "POST",
    path: "/v1/security/sign-in-phones/{id}/clear", params: SignInPhoneParams,
    response: SignInPhoneView }),
  ten(SELF_ROLES, { id: "sendSignInPhoneCode", method: "POST",
    path: "/v1/me/sign-in-phone/code", response: SmsCodeSendResponse }),
  ten(SELF_ROLES, { id: "confirmSignInPhone", method: "POST",
    path: "/v1/me/sign-in-phone/confirm", body: SmsCodeVerifyRequest,
    response: SignInPhoneView }),
  ten(IT_AND_OWNER_HR, { id: "listSupportSeats", method: "GET",
    path: "/v1/security/support-seats", response: SupportSeatList }),
  ten(["hr", "it"], { id: "grantSupportSeat", method: "POST",
    path: "/v1/security/support-seats", body: SupportSeatGrant,
    response: SupportSeat, status: 201 }),
  ten(["hr", "it"], { id: "revokeSupportSeat", method: "POST",
    path: "/v1/security/support-seats/{id}/revoke", ...seat,
    response: SupportSeat }),
  ten(["hr", "it"], { id: "attemptSupportOpen", method: "POST",
    path: "/v1/security/support-seats/{id}/access-check", ...seat,
    body: SupportOpenRequest, response: SupportOpenResponse }),
  ten(IT_AND_OWNER_HR, { id: "listSupportAccessLog", method: "GET",
    path: "/v1/security/support-access-log",
    response: SupportAccessLogList }),
];
