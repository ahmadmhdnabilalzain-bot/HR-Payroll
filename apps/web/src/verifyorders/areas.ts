import type { Area } from "../nav/types";

/**
 * The order list (`#/verify-orders`). The id starts with
 * "hireplus.verifylink.", so it is listed only while the switch is on.
 * HR only; IT never sees it.
 */
export const AREAS: readonly Area[] = [
  { id: "hireplus.verifylink.orders", section: "people", group: "hiring",
    label: { en: "Background check orders", ar: "طلبات التحقق من الخلفية" },
    status: "live", archetype: "custom", roles: ["hr"], noIt: true,
    route: { section: "verify-orders" },
    keywords: "background check provider link order consent candidate " +
      "new joiner documents demo connector result decision hold clear" },
];
