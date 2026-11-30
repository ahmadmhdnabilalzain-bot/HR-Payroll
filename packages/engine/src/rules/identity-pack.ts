import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { ParamValue, RuleParam, RulePack } from "./types";

function conv(value: ParamValue): RuleParam {
  return { value, status: "convention", source: sourceOf("ENGINE_CONVENTION") };
}

/**
 * Identity-claim conventions. None of these is a legal rule: they are
 * engineering choices about how to read sign-in assertions. Lists are
 * comma separated because a param holds one scalar.
 */
const IDENTITY: Record<string, RuleParam> = {
  // A token older than this (plus the skew) is refused.
  maxTokenAgeSeconds: conv(600),
  skewMinSeconds: conv(30),
  skewMaxSeconds: conv(300),
  skewDefaultSeconds: conv(120),
  // Authentication method values (RFC 8176 style) meaning multi-factor.
  oidcMfaValues: conv("mfa"),
  // SAML authentication context classes meaning multi-factor.
  samlMfaValues: conv(
    "urn:oasis:names:tc:SAML:2.0:ac:classes:MobileTwoFactorContract," +
    "urn:oasis:names:tc:SAML:2.0:ac:classes:TimeSyncToken"),
  samlEmailAttributes: conv(
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/upn," +
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress," +
    "urn:oid:0.9.2342.19200300.100.1.3,email,mail,upn"),
  samlNameAttributes: conv(
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name," +
    "displayName"),
  samlGroupAttributes: conv(
    "http://schemas.xmlsoap.org/claims/Group,groups,memberOf,roles"),
  // Attributes whose presence says the group list was left out.
  samlGroupOverageAttributes: conv("groups.link"),
  // Token claims carrying groups and roles; the overage flag name.
  oidcGroupClaims: conv("groups,roles"),
  oidcGroupOverageFlag: conv("hasgroups"),
};

const IDENTITY_V1: RulePack = {
  id: "identity-claims",
  version: "2026-11-30",
  effectiveFrom: "2026-01-01",
  effectiveTo: null,
  params: IDENTITY,
};

export const IDENTITY_PACKS: readonly RulePack[] =
  deepFreeze([IDENTITY_V1]);
