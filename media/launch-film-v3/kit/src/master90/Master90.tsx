import React from "react";
import { Dither } from "../kit";
import { ShotFilm } from "./engine";
import { SHOTS } from "./shots";

/** The 90-second master, 1920x1080 at 24 fps (render with --scale 2 for the 3840x2160 delivery). */
export const Master90: React.FC = () => (
  <>
    <ShotFilm shots={SHOTS} />
    <Dither opacity={0.03} />
  </>
);
