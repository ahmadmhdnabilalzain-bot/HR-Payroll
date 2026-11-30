import React from "react";
import { AbsoluteFill } from "remotion";
import { SubFrame } from "./time";

export type ShutterBlurProps = {
  /** number of sub-frame copies. 6 is the default; 8 for fast whips. Cost is linear. */
  samples?: number;
  /** exposure length in frames. 0.5 = 180 degree shutter (film default). Raise to 1-2 for a stylised whip. */
  shutter?: number;
  enabled?: boolean;
  /** blur radius in px applied to every sample. Fills the gaps between copies when the subject moves further than a few px per sample (kills stair-step ghosting). */
  smoothPx?: number;
  children: React.ReactNode;
};

/**
 * Real shutter smear: the child tree is rendered at several fractional frames across the
 * exposure and averaged (copy i drawn at opacity 1/(i+1), which is an exact running mean).
 * Everything inside must read time from useKitFrame(). Use on the ONE element that snaps
 * (a whip, a slam). Blurring slow motion only makes it soft (hyperframes motion-blur rule).
 */
export const ShutterBlur: React.FC<ShutterBlurProps> = ({ samples = 6, shutter = 0.5, enabled = true, smoothPx = 0, children }) => {
  if (!enabled || samples < 2 || shutter <= 0) return <>{children}</>;
  return (
    <AbsoluteFill>
      {Array.from({ length: samples }).map((_, i) => {
        const off = (i / (samples - 1) - 0.5) * shutter;
        return (
          <AbsoluteFill key={i} style={{ opacity: 1 / (i + 1), filter: smoothPx > 1.2 ? `blur(${smoothPx}px)` : undefined }}>
            <SubFrame by={off}>{children}</SubFrame>
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};
