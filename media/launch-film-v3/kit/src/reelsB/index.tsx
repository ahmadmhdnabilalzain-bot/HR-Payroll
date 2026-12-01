import React from "react";
import { Composition } from "remotion";
import { ReelB, reelFrames } from "./Reel";
/** Compositions of reels 4 to 6, registered by one line in Root.tsx. */
export const reelsB = () => ["Reel4"].map((id) => <Composition key={`RB-${id}`} id={`RB-${id}`} component={ReelB as any} durationInFrames={reelFrames(id)} fps={30} width={1080} height={1920} defaultProps={{ id }} />);
