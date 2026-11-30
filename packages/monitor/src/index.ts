/**
 * The pure parts: settings, the text scrubber, the event builder, the
 * route pattern and the opaque user hash. No SDK import, so the web
 * bundle only loads the SDK when it calls `./browser`.
 */
export * from "./config";
export { guard, scrubEvent, scrubTransaction } from "./event";
export type { ScrubOptions } from "./event";
export { routePattern } from "./route";
export { opaqueUserId, sha256Hex } from "./sha256";
export { scrubText } from "./text";
export * from "./report";
export * from "./group";
export * from "./alerts";
export * from "./uptime";
