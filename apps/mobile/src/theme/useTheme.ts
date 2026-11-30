import { useColorScheme } from "react-native";
import {
  darkPalette, lightPalette, radius, space, typeScale,
  type Palette,
} from "./tokens";

export interface Theme {
  scheme: "light" | "dark";
  colors: Palette;
  type: typeof typeScale;
  space: typeof space;
  radius: typeof radius;
}

/** The theme for the system colour scheme (light when unknown). */
export function useTheme(): Theme {
  const dark = useColorScheme() === "dark";
  return {
    scheme: dark ? "dark" : "light",
    colors: dark ? darkPalette : lightPalette,
    type: typeScale,
    space,
    radius,
  };
}
