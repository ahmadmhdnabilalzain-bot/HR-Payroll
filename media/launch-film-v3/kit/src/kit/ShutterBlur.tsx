import React from "react";
import { AbsoluteFill } from "remotion";
import { SubFrame } from "./time";

export type ShutterBlurProps = {
  /** number of sub-frame copies, rounded UP to a power of two (4, 8, 16). Cost is linear. */
  samples?: number;
  /** exposure length in frames. 0.5 = 180 degree shutter (film default). Raise to 1-2 for a stylised whip. */
  shutter?: number;
  enabled?: boolean;
  /** blur radius in px applied to every sample. Fills the gaps between copies when the subject moves further than a few px per sample (kills stair-step ghosting). */
  smoothPx?: number;
  children: React.ReactNode;
};

/**
 * Real shutter smear: the child tree is rendered at several fractional frames across the exposure and averaged.
 *
 * The average is built as a balanced binary tree of 50 % overlays (4 copies = 2 levels, 16 copies = 4 levels) instead of
 * a running mean of N stacked layers. Every composite rounds to 8 bit, and 15 stacked layers darkened a dark ground by
 * about 6 levels in the reel (a visible pop on the first and last frame of a whip); the tree has log2(N) roundings.
 *
 * Everything inside must read time from useKitFrame(). Use on the ONE element that snaps (a whip, a slam). Blurring slow
 * motion only makes it soft (hyperframes motion-blur rule).
 */
export const ShutterBlur: React.FC<ShutterBlurProps> = ({ samples = 8, shutter = 0.5, enabled = true, smoothPx = 0, children }) => {
  if (!enabled || samples < 2 || shutter <= 0) return <>{children}</>;
  const n = Math.pow(2, Math.ceil(Math.log2(samples)));
  const leaves: React.ReactNode[] = Array.from({ length: n }).map((_, i) => {
    const off = (i / (n - 1) - 0.5) * shutter;
    return (
      <AbsoluteFill key={i} style={{ filter: smoothPx > 1.2 ? `blur(${smoothPx}px)` : undefined }}>
        <SubFrame by={off}>{children}</SubFrame>
      </AbsoluteFill>
    );
  });
  const tree = (items: React.ReactNode[], key: string): React.ReactNode =>
    items.length === 1 ? (
      items[0]
    ) : (
      <AbsoluteFill key={key}>
        <AbsoluteFill>{tree(items.slice(0, items.length / 2), key + "a")}</AbsoluteFill>
        <AbsoluteFill style={{ opacity: 0.5 }}>{tree(items.slice(items.length / 2), key + "b")}</AbsoluteFill>
      </AbsoluteFill>
    );
  // each 8-bit composite still rounds down by about 0.43 levels on a dark ground; a white veil of the same size cancels it
  const levels = Math.log2(n);
  return (
    <AbsoluteFill>
      {tree(leaves, "t")}
      <AbsoluteFill style={{ background: "#fff", opacity: levels * 0.0018 }} />
    </AbsoluteFill>
  );
};
