import { FPS } from "../theme";
import { Key, camAt } from "./fx";
import { scenes } from "./scene";

/** Chain 2 (S06 Home, S07 People, S08 Pay run) is one camera over one world.
 *  World layout, in product design pixels: Home at (0,0) 1440x1240, People at PEOPLE, Pay run at PAY. */
export const PEOPLE = { x: 1900, y: 120 };
export const PAY = { x: 3800, y: 40 };
export const HOME_HERO = { x: 264, y: 226 }; // top-left of the Home hero figure in plane px (calibrated on a still)
export const HOME_HERO_SIZE = 56;

const r = (id: string, i: number) => Math.round(scenes[id].lines[i].rel * FPS);
const e = (id: string, i: number) => r(id, i) + Math.round((scenes[id].lines[i].end - scenes[id].lines[i].start) * FPS);
export const off = (id: string) => scenes[id].startFrame - scenes["S06"].startFrame;

export function chain2Keys(): Key[] {
  const o7 = off("S07"), o8 = off("S08");
  const k: Key[] = [
    { f: 0, s: 2.9, x: 430, y: 262 },
    { f: e("S06", 1) - 54, s: 2.9, x: 430, y: 262 },
    { f: r("S06", 2) - 4, s: 0.92, x: 720, y: 610 },
    { f: r("S06", 2) + 14, s: 0.92, x: 720, y: 610 },
    { f: e("S06", 2) - 2, s: 2.0, x: 560, y: 330 },
    // hold on the decision, then whip to People
    { f: o7 - 4, s: 2.0, x: 560, y: 330 },
    { f: o7 + 22, s: 1.18, x: PEOPLE.x + 700, y: PEOPLE.y + 430 },
    { f: o7 + r("S07", 1), s: 1.3, x: PEOPLE.x + 760, y: PEOPLE.y + 420 },
    { f: o7 + e("S07", 2), s: 1.72, x: PEOPLE.x + 960, y: PEOPLE.y + 520 },
    { f: o7 + e("S07", 3) + 6, s: 1.5, x: PEOPLE.x + 900, y: PEOPLE.y + 520 },
    // whip to Pay run
    { f: o8 + 20, s: 1.15, x: PAY.x + 720, y: PAY.y + 360 },
    { f: o8 + r("S08", 2) - 20, s: 1.15, x: PAY.x + 720, y: PAY.y + 380 },
    { f: o8 + r("S08", 2) + 12, s: 1.8, x: PAY.x + 470, y: PAY.y + 330 },
    { f: o8 + r("S08", 3), s: 1.8, x: PAY.x + 470, y: PAY.y + 470 },
    { f: o8 + e("S08", 4), s: 1.55, x: PAY.x + 560, y: PAY.y + 470 },
    // dive into the spine: it dissolves into the S09 chain
    { f: off("S09") + 22, s: 2.6, x: PAY.x + 726, y: PAY.y + 208 },
  ];
  return k;
}
export const CHAIN2 = chain2Keys();
export const chain2Cam = (cf: number) => camAt(CHAIN2, cf);
