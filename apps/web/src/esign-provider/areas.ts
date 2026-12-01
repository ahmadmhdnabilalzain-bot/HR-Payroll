// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * Three pages. The provider registry sits with the other connections in
 * Setup, where the switch is. Sending and the status panel sit under
 * People, beside the signing pages, for HR and the General manager.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.esign-provider", section: "setup", group: "data",
    label: { en: "Signature providers", ar: "مزودو التوقيع" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "esign-provider", rest: ["setup"] },
    keywords: "e-signature signature provider demo connector outside " +
      "service switch fallback built-in signing registry" },
  { id: "people.esign-send", section: "people", group: "moves",
    label: { en: "Send for signature", ar: "إرسال للتوقيع" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "esign-provider", rest: ["send"] },
    keywords: "send signature provider envelope demo document sign " +
      "built-in fallback" },
  { id: "people.esign-status", section: "people", group: "moves",
    label: { en: "Signature status", ar: "حالة التوقيع" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "esign-provider", rest: ["status"] },
    keywords: "signature status envelope sent viewed signed certificate " +
      "record signed file provider" },
];
