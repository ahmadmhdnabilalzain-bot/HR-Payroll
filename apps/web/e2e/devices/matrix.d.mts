export interface Device {
  name: string;
  engine: "chromium" | "webkit";
  family: string;
  opts: Record<string, unknown>;
}
export const LIMITS: { tap: number; inputFont: number; slack: number };
export const DEVICES: Device[];
export const ROLES: string[];
export const ORIENTATIONS: string[];
