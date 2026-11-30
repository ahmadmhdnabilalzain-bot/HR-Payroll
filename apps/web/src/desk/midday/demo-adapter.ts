import { addDaysIso, daysBetweenIso } from "../ctx";
import type { WeatherPort } from "./port";

/**
 * The demo adapter: made-up heat readings so the page has something to
 * show. A fixed rule of the day number (no random, no clock), so a test
 * reads the same days the screen does. It is not weather.
 */
export const demoWeather = (asOf: string): WeatherPort => ({
  info: { id: "demo-weather", demo: true, asOf },
  readings: (from, to) => {
    const n = daysBetweenIso(from, to);
    return Array.from({ length: Math.max(0, n + 1) }, (_x, i) => ({
      day: addDaysIso(from, i),
      heatIndex: 36 + ((daysBetweenIso("2026-01-01", from) + i) * 5) % 11,
    }));
  },
});
