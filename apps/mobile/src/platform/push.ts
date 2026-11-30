import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import type { PushMessage, PushPort } from "../core/ports";

const native = Platform.OS !== "web";

if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

function linkOf(data: unknown): string | null {
  if (typeof data !== "object" || data === null) return null;
  const link = (data as Record<string, unknown>)["link"];
  return typeof link === "string" ? link : null;
}

/** Local demo notifications only; on the web: denied, no-ops. */
export const pushPort: PushPort = {
  async requestPermission() {
    if (!native) return "denied";
    try {
      const cur = await Notifications.getPermissionsAsync();
      if (cur.granted) return "granted";
      const asked = await Notifications.requestPermissionsAsync();
      return asked.granted ? "granted" : "denied";
    } catch (e) {
      console.warn("notification permission check failed", e);
      return "denied";
    }
  },
  async showLocal(m: PushMessage) {
    if (!native) return;
    await Notifications.scheduleNotificationAsync({
      content: { title: m.title, body: m.body, data: { link: m.link } },
      trigger: null,
    });
  },
  onTap(cb) {
    if (!native) return () => undefined;
    const sub = Notifications.addNotificationResponseReceivedListener(
      (r) => cb(linkOf(r.notification.request.content.data)),
    );
    return () => sub.remove();
  },
};
