/** Wording for phone clock-in refusals. */
export const EN: Record<string, string> = {
  PHONE_NO_POSITION: "The phone did not report a usable position.",
  PHONE_NO_FENCE: "No site has a location fence yet. Ask HR to set one.",
  PHONE_WEAK_FIX:
    "The phone's position is only accurate to {accuracy} m. Move to open " +
    "sky and try again (at most {max} m).",
  PHONE_OUTSIDE_FENCE:
    "You are {distance} m from {site}; the fence is {fence} m.",
  PHONE_IMPOSSIBLE_TRAVEL:
    "The move since your last punch is faster than road travel.",
};
