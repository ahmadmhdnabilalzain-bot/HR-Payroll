import React from "react";
import { Composition, continueRender, delayRender, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";
import { KitReel, REEL_FRAMES } from "./KitReel";
import { GroundTest, MaskUpTest, TypeModes } from "./Tests";
import { HEIGHT, WIDTH } from "./kit";
import { Film, FPS, TOTAL_FRAMES } from "./film/Film";
import { Master90 } from "./master90/Master90";
import { FPS as M_FPS, TOTAL_FRAMES as M_TOTAL } from "./master90/theme";

// Fonts: IBM Plex Sans, three weights, loaded once; the render waits for them (no fallback-font flicker).
const handle = delayRender("IBM Plex Sans");
Promise.all(
  [400, 500, 600].map((w) => loadFont({ family: "IBM Plex Sans", url: staticFile(`IBMPlexSans-${w}.ttf`), weight: String(w) })),
)
  .then(() => continueRender(handle))
  .catch((e) => {
    console.error("font load failed", e);
    continueRender(handle);
  });

export const Root: React.FC = () => (
  <>
    <Composition id="Master90" component={Master90} durationInFrames={M_TOTAL} fps={M_FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Film" component={Film} durationInFrames={TOTAL_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="KitReel" component={KitReel} durationInFrames={REEL_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="TypeModes" component={TypeModes} durationInFrames={90} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="GroundTest" component={GroundTest} durationInFrames={11} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="MaskUpTest" component={MaskUpTest} durationInFrames={30} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
