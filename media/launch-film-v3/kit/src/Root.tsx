import React from "react";
import { Composition, continueRender, delayRender, staticFile } from "remotion";
import { Fast, FAST_FRAMES } from "./fast/Fast";
import { Look2, LOOK2_FRAMES } from "./fast/Look2";
import { LogoDir } from "./logo/Dirs";
import { Cover } from "./logo/Cover";
import COVERS from "./logo/covers.json";
import { Sting, STING, BUG } from "./logo/Sting";
import { loadFont } from "@remotion/fonts";
import { KitReel, REEL_FRAMES } from "./KitReel";
import { GroundTest, MaskUpTest, TypeModes } from "./Tests";
import { HEIGHT, WIDTH } from "./kit";
import { Film, FPS, TOTAL_FRAMES } from "./film/Film";
import { Master90 } from "./master90/Master90";
import { FPS as M_FPS, TOTAL_FRAMES as M_TOTAL } from "./master90/theme";
import { Main, MAIN_FRAMES, Reels, REELS_FRAMES, ReelFilm, REELS } from "./main/Main";

// Fonts: IBM Plex Sans, three weights, loaded once; the render waits for them (no fallback-font flicker).
const handle = delayRender("IBM Plex Sans");
Promise.all(
  [...[400, 500, 600].map((w) => loadFont({ family: "IBM Plex Sans", url: staticFile(`IBMPlexSans-${w}.ttf`), weight: String(w) })),
   ...[400, 500].map((w) => loadFont({ family: "IBM Plex Sans Arabic", url: staticFile(`IBMPlexSansArabic-${w}.woff2`), weight: String(w) }))],
)
  .then(() => continueRender(handle))
  .catch((e) => {
    console.error("font load failed", e);
    continueRender(handle);
  });

export const Root: React.FC = () => (
  <>
    {(["A", "B", "C"] as const).map((d) => <Composition key={d} id={`Logo${d}`} component={LogoDir} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{ dir: d }} />)}
    <Composition id="StingEnWide" component={Sting} durationInFrames={STING} fps={30} width={1920} height={1080} defaultProps={{ lang: "en", bug: false, cta: false, audio: true }} />
    <Composition id="StingEnTall" component={Sting} durationInFrames={STING} fps={30} width={1080} height={1920} defaultProps={{ lang: "en", bug: false, cta: false, audio: true }} />
    <Composition id="StingArWide" component={Sting} durationInFrames={STING} fps={30} width={1920} height={1080} defaultProps={{ lang: "ar", bug: false, cta: false, audio: true }} />
    <Composition id="StingArTall" component={Sting} durationInFrames={STING} fps={30} width={1080} height={1920} defaultProps={{ lang: "ar", bug: false, cta: false, audio: true }} />
    <Composition id="StingBugWide" component={Sting} durationInFrames={BUG} fps={30} width={1920} height={1080} defaultProps={{ lang: "en", bug: true, cta: false, audio: true }} />
    <Composition id="StingBugTall" component={Sting} durationInFrames={BUG} fps={30} width={1080} height={1920} defaultProps={{ lang: "en", bug: true, cta: false, audio: true }} />
    {(COVERS as any[]).map((c) => <Composition key={c.id} id={`Cover-${c.id}`} component={Cover as any} durationInFrames={1} fps={30} width={c.tall ? 1080 : 1920} height={c.tall ? 1920 : 1080} defaultProps={c} />)}
    <Composition id="Look2" component={Look2} durationInFrames={LOOK2_FRAMES} fps={30} width={1920} height={1080} defaultProps={{ audio: true }} />
    <Composition id="Fast" component={Fast} durationInFrames={FAST_FRAMES} fps={30} width={1920} height={1080} defaultProps={{ audio: true }} />
    <Composition id="MainWide" component={Main} durationInFrames={MAIN_FRAMES} fps={24} width={1920} height={1080} defaultProps={{ audio: true }} />
    <Composition id="MainTall" component={Main} durationInFrames={MAIN_FRAMES} fps={24} width={1080} height={1920} defaultProps={{ audio: true }} />
    {REELS.map((r) => <Composition key={r.id} id={r.id} component={ReelFilm} durationInFrames={Math.round(r.total * 24)} fps={24} width={1080} height={1920} defaultProps={{ id: r.id, audio: true }} />)}
    <Composition id="Reels60" component={Reels} durationInFrames={REELS_FRAMES} fps={24} width={1080} height={1920} defaultProps={{ audio: true }} />
    <Composition id="Master90" component={Master90} durationInFrames={M_TOTAL} fps={M_FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Film" component={Film} durationInFrames={TOTAL_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="KitReel" component={KitReel} durationInFrames={REEL_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="TypeModes" component={TypeModes} durationInFrames={90} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="GroundTest" component={GroundTest} durationInFrames={11} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="MaskUpTest" component={MaskUpTest} durationInFrames={30} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
