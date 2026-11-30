import type { Clock } from "./clock";
import type { PushMessage, PushPort } from "./ports";
import type { Locale } from "./views";

/** Fictional demo text, both languages. */
export const DEMO_PUSH = {
  title: { en: "Demo push", ar: "إشعار تجريبي" },
  body: {
    en: "Two approvals are waiting for you. This is a demo.",
    ar: "لديك موافقتان بانتظارك. هذا إشعار تجريبي.",
  },
};

export const DEMO_LINK = "mubinflow://approvals";

export function demoMessage(clock: Clock, locale: Locale): PushMessage {
  return {
    id: `demo-${clock.now().toISOString()}`,
    title: DEMO_PUSH.title[locale],
    body: DEMO_PUSH.body[locale],
    link: DEMO_LINK,
  };
}

/** Asks permission, then shows the local demo push. */
export async function demoPush(
  push: PushPort,
  clock: Clock,
  locale: Locale,
): Promise<"shown" | "denied"> {
  if ((await push.requestPermission()) !== "granted") return "denied";
  await push.showLocal(demoMessage(clock, locale));
  return "shown";
}
