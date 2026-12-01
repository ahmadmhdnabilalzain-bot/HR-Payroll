import React from "react";
import { Composition } from "remotion";
import { Reel1, R1_FRAMES } from "./Reel1";
import { Reel2, R2_FRAMES } from "./Reel2";
import { Reel3, R3_FRAMES } from "./Reel3";

/* Reels 1 to 3, registered from Root.tsx by one line. */
const LIST = [{ id: "ReelA1", c: Reel1, n: R1_FRAMES }, { id: "ReelA2", c: Reel2, n: R2_FRAMES }, { id: "ReelA3", c: Reel3, n: R3_FRAMES }];
export const ReelsA: React.FC = () => <>{LIST.map((r) => <Composition key={r.id} id={r.id} component={r.c} durationInFrames={r.n} fps={30} width={1080} height={1920} defaultProps={{ audio: true }} />)}</>;
