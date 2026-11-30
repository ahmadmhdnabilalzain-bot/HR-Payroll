// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
/**
 * A PORT is the seam to a system the company owns elsewhere (a calendar,
 * a bank balance, a weather feed, a work tracker, a building system).
 * The screen reads only what the port's interface returns; the demo
 * ships ONE adapter, labelled as a demo adapter on the screen. A real
 * adapter is a later job that needs the client's account; nothing here
 * calls any outside service, and the port never carries a person's
 * private content (see each idea's own contract).
 */
export interface PortAdapterInfo<Id extends string = string> {
  /** The adapter's id ("demo-calendar"). */
  id: Id;
  /** True only for the demo adapter in this repository. */
  demo: boolean;
  /** When the data was last read: the demo's today, never a clock. */
  asOf: string;
}

/** The words every screen shows beside a port's data. */
export const DEMO_ADAPTER_WORDS = {
  en: "Demo adapter: sample data made for this demo, not a live " +
    "connection. A real connection needs your company's own account.",
  ar: "محوّل تجريبي: بيانات نموذجية أُعدّت لهذا العرض، وليست اتصالاً " +
    "مباشراً. الاتصال الفعلي يحتاج إلى حساب شركتكم.",
} as const;

export const portNote = (a: Pick<PortAdapterInfo, "demo">,
  lang: "en" | "ar"): string => a.demo ? DEMO_ADAPTER_WORDS[lang] : "";
