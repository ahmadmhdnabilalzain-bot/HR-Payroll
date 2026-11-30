import React from "react";
import { Dither } from "../kit";
import { FPS, ShotFilm, TOTAL, spansOf } from "./engine";
import { SHOTS } from "./shotlist";

export { FPS };
export const TOTAL_FRAMES = TOTAL;
export const spans = () => spansOf(SHOTS);

export const Film: React.FC = () => (
  <>
    <ShotFilm shots={SHOTS} />
    <Dither />
  </>
);
