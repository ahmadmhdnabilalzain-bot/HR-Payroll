// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

/**
 * Setup, Access and sign-off: the security controls that have a page in
 * the demo. Each is one Feature switches setting (feature-switch/mirror.ts,
 * off by default): HR and the General manager turn it on, and only then do
 * the page, its navigation entry and its URL open. Support access is
 * granted by IT or HR only. Pay is never a support scope.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.security-ip", section: "setup", group: "access",
    label: { en: "Sign-in networks", ar: "شبكات تسجيل الدخول" },
    status: "live", archetype: "LF", roles: ["hr", "it"],
    route: { section: "setup", rest: ["security", "ip"] },
    keywords: "S23 sign-in network ip address allow list range cidr " +
      "office head office only from these networks security" },
  { id: "setup.security-sign-in-code", section: "setup", group: "access",
    label: { en: "Sign-in with a mobile code",
      ar: "تسجيل الدخول برمز الهاتف" },
    status: "live", archetype: "ST", roles: ["hr", "gm", "it"],
    route: { section: "setup", rest: ["security", "sign-in-code"] },
    keywords: "S23 sign-in mobile code sms text message one-time second " +
      "step two factor mfa security" },
  { id: "setup.security-support", section: "setup", group: "access",
    label: { en: "Support access", ar: "وصول الدعم الفني" },
    status: "live", archetype: "LF", roles: ["hr", "gm", "it"],
    route: { section: "setup", rest: ["security", "support"] },
    keywords: "S24 support vendor seat grant revoke access log scope " +
      "time-boxed helpdesk reports setup read only pay never security" },
  { id: "setup.security-uae-pass", section: "setup", group: "access",
    label: { en: "UAE Pass sign-in", ar: "تسجيل الدخول بواسطة UAE Pass" },
    status: "live", archetype: "ST", roles: ["hr", "gm", "it"],
    route: { section: "setup", rest: ["security", "uae-pass"] },
    keywords: "S23 uae pass emirates id national id demo connector " +
      "sign-in button link security" },
];
