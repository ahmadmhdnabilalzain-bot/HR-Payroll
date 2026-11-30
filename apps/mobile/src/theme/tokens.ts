/**
 * Design tokens for the phone app, mirroring apps/web/src/theme/
 * tokens.css: ink and paper, one cool grey family, colour for state
 * only (and always with a word). Light and dark are equals.
 */

export interface Palette {
  bg: string;
  surface: string;
  surface2: string;
  text: string;
  textMuted: string;
  textFaint: string;
  border: string;
  hairline: string;
  ink: string;
  onInk: string;
  buttonSecondary: string;
  onButtonSecondary: string;
  disabledBg: string;
  disabledText: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  success: string;
  successSoft: string;
  scrim: string;
}

export const lightPalette: Palette = {
  bg: "#f4f6f8",
  surface: "#ffffff",
  surface2: "#f1f2f4",
  text: "#10151c",
  textMuted: "#5b6068",
  textFaint: "#868c95",
  border: "#c9ccd1",
  hairline: "#e4e6e9",
  ink: "#10151c",
  onInk: "#ffffff",
  buttonSecondary: "#e4e6e9",
  onButtonSecondary: "#10151c",
  disabledBg: "#e4e6e9",
  disabledText: "#868c95",
  danger: "#b42318",
  dangerSoft: "#fbe9e7",
  warning: "#8a5300",
  warningSoft: "#fdf1dc",
  success: "#2d6a4f",
  successSoft: "#e7efea",
  scrim: "#10151c",
};

export const darkPalette: Palette = {
  bg: "#0d1116",
  surface: "#161b22",
  surface2: "#1d232b",
  text: "#f1f2f4",
  textMuted: "#aeb3ba",
  textFaint: "#868c95",
  border: "#3b414a",
  hairline: "#262c34",
  ink: "#f4f6f8",
  onInk: "#10151c",
  buttonSecondary: "#262c34",
  onButtonSecondary: "#f1f2f4",
  disabledBg: "#262c34",
  disabledText: "#6c727b",
  danger: "#f2877d",
  dangerSoft: "#3a1d1a",
  warning: "#e5b062",
  warningSoft: "#33270f",
  success: "#7fc4a0",
  successSoft: "#17281f",
  scrim: "#000000",
};

export type TextStep =
  | "caption" | "meta" | "body" | "headline"
  | "title" | "largeTitle" | "display";

export interface TypeStep { size: number; lineHeight: number }

/** 12 / 13 / 15 / 17 / 22 / 28 / 56 with their line heights. */
export const typeScale: Readonly<Record<TextStep, TypeStep>> = {
  caption: { size: 12, lineHeight: 16 },
  meta: { size: 13, lineHeight: 18 },
  body: { size: 15, lineHeight: 22 },
  headline: { size: 17, lineHeight: 24 },
  title: { size: 22, lineHeight: 28 },
  largeTitle: { size: 28, lineHeight: 34 },
  display: { size: 56, lineHeight: 60 },
};

/** A 4-pt grid. */
export const space = {
  s1: 4, s2: 8, s3: 12, s4: 16, s5: 24, s6: 32, s7: 48, s8: 64,
} as const;

export const radius = { control: 8, panel: 12, large: 20, pill: 999 } as const;

/** The smallest tap target, in points. */
export const MIN_TARGET = 44;

/** Side gutter of every screen. */
export const GUTTER = space.s4;
