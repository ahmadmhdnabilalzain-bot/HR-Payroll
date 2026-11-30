import * as LocalAuthentication from "expo-local-authentication";
import { Platform } from "react-native";
import type { BiometricPort, BiometricResult } from "../core/ports";

const CANCELLED = new Set(["user_cancel", "app_cancel", "system_cancel"]);

function failure(error: string): BiometricResult {
  if (CANCELLED.has(error)) return { ok: false, reason: "cancelled" };
  if (error === "not_enrolled") {
    return { ok: false, reason: "not-enrolled" };
  }
  if (error === "not_available") return { ok: false, reason: "unavailable" };
  return { ok: false, reason: "failed" };
}

/** expo-local-authentication; on the web it is simply "none". */
export const biometricPort: BiometricPort = {
  async available() {
    if (Platform.OS === "web") return "none";
    if (!(await LocalAuthentication.hasHardwareAsync())) return "none";
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    return enrolled ? "ready" : "not-enrolled";
  },
  async authenticate(promptText) {
    if (Platform.OS === "web") return { ok: false, reason: "unavailable" };
    const r = await LocalAuthentication.authenticateAsync({
      promptMessage: promptText,
    });
    return r.success ? { ok: true } : failure(r.error);
  },
};
