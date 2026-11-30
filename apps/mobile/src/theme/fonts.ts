import { Montserrat_700Bold }
  from "@expo-google-fonts/montserrat/700Bold";
import { useFonts } from "expo-font";

export const WORDMARK_FONT = "Montserrat_700Bold";

export type FontState = "loading" | "loaded" | "failed";

let warned = false;

/**
 * Loads Montserrat for the wordmark only. While loading, and if the
 * load fails, callers use the system font; a failure is logged once.
 */
export function useBrandFont(): FontState {
  const [loaded, error] = useFonts({ [WORDMARK_FONT]: Montserrat_700Bold });
  if (error !== null && !warned) {
    warned = true;
    console.warn("Montserrat failed to load; using the system font", error);
  }
  if (error !== null) return "failed";
  return loaded ? "loaded" : "loading";
}
