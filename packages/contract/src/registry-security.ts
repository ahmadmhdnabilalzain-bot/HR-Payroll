import type { z } from "zod";
import {
  IpAllowListBody,
  IpCheckRequest,
  IpCheckResponse,
} from "./security-ip";
import {
  SupportAccessLogEntry,
  SupportSeat,
  SupportSeatGrant,
} from "./security-support";
import {
  SignInPhoneBody,
  SignInPhoneView,
  IpAllowListView,
  SupportAccessLogList,
  SupportOpenRequest,
  SupportOpenResponse,
  SupportSeatList,
} from "./security-views";
import {
  SmsCodeSendRequest,
  SmsCodeSendResponse,
  SmsCodeVerifyRequest,
  SmsCodeVerifyResponse,
  SmsSignInSettings,
} from "./security-sms";

/** Named security schemas: OpenAPI components and `EXAMPLES` keys. */
export const SECURITY_SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  IpAllowListBody,
  IpAllowListView,
  IpCheckRequest,
  IpCheckResponse,
  SupportSeatGrant,
  SupportSeat,
  SupportSeatList,
  SupportAccessLogEntry,
  SupportAccessLogList,
  SupportOpenRequest,
  SupportOpenResponse,
  SmsCodeSendRequest,
  SmsCodeSendResponse,
  SmsCodeVerifyRequest,
  SmsCodeVerifyResponse,
  SmsSignInSettings,
  SignInPhoneBody,
  SignInPhoneView,
};
