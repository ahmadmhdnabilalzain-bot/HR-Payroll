/**
 * MubinFlow motion kit: look tokens.
 * Dark stage, paper product screens, ONE warm accent, IBM Plex Sans.
 * Paper and ink values come from the product (concept D tokens); the accent is the
 * product's warning amber lifted for a dark stage.
 */
export const C = {
  stage: "#0F0F0E",
  stage2: "#171715",
  stage3: "#242422",
  stageLine: "#34332F",
  onStage: "#F2F0EA",
  onStage2: "#B9B6AC",
  paper: "#FAF9F6",
  paper2: "#F1EFE9",
  paper3: "#E7E4DC",
  line: "#DCD9D0",
  ink: "#15140F",
  ink2: "#46443C",
  ink3: "#66635A",
  /** the single warm accent. Use for one word, one underline, one flash. Never for fills of whole screens. */
  accent: "#F0B65A",
  accentDeep: "#C98A1F",
} as const;

export const FONT = '"IBM Plex Sans", system-ui, sans-serif';
export const NUMS = '"tnum" 1, "lnum" 1';
export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
