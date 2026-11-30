import type { Device } from "./matrix.mjs";

export function runConfig(
  cfg: { device: Device | undefined; orientation: string; lang: string },
  o: {
    out: string;
    shots: string;
    base: string | undefined;
    roles: string[];
    routes?: string[];
    resume: boolean;
    log: (s: string) => void;
  },
  // The records are read by shape in the spec.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<any[]>;
