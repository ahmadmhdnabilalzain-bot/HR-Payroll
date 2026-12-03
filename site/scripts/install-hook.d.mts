export const HOOK_MARKER: string;
export function installHook(
  hooksDir: string,
  options?: { ci?: boolean },
): "installed" | "already installed" | "foreign hook present" | "skipped in CI";
