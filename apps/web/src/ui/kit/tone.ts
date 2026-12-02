/**
 * Tones of the Visual v2 kit. A status tone (positive, attention,
 * critical, info) carries meaning and always comes with a word or an
 * icon. "accent" is the brand; "neutral" is grey.
 */
export type KitTone = "accent" | "positive" | "attention" | "critical"
  | "info" | "neutral";

/**
 * Decorative hue families for things that only need telling apart (an
 * everyday-job tile, a category): the same eight tints the avatars
 * use. They never mean a state.
 */
export type KitHue = "viridian" | "ochre" | "blue" | "clay" | "slate"
  | "sand" | "sea" | "olive";
