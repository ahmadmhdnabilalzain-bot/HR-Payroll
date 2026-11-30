// Shared constants for the training-video pipeline.
// Nothing here is a secret. Renders and models live outside the repo,
// under WORK (default /tmp/claude-0/media/tv).
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, "..");           // media/training-video
export const REPO = path.resolve(ROOT, "..", "..");     // worktree root
export const WEB = path.join(REPO, "apps", "web");

export const BASE = process.env.TV_BASE ?? "http://localhost:4431";
export const WORK = process.env.TV_WORK ?? "/tmp/claude-0/media/tv";
export const OUT = process.env.TV_OUT ?? "/tmp/claude-0/media";
export const LOCK = "/tmp/claude-0/media.lock";

export const W = 1920;
export const H = 1080;
export const FPS = 30;
/** Capture scale. CDP screencast frames are always CSS-pixel sized in
 * headless Chromium (measured: 1920x1080 at DSF 1.5 and 2), so 1 it is;
 * zooms are cropped and Lanczos-scaled in compose.mjs. */
export const DSF = Number(process.env.TV_DSF ?? "1");

export const VOICE = process.env.TV_VOICE ?? "bm_george";
export const SPEED = Number(process.env.TV_SPEED ?? "0.95");
/** Silence kept after each spoken step so the screen can settle. */
export const GAP = 0.45;

export const MODEL_DIR = process.env.TV_MODELS ?? "/tmp/claude-0/media/tts-models";

// Playwright comes from the web app's dependencies (no second install).
const req = createRequire(path.join(WEB, "package.json"));
export const { chromium } = req("@playwright/test");

export const chapterDir = (id) => path.join(WORK, id);
