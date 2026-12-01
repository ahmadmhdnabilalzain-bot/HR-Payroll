export const SEATS: string[];
export const shape: (route: string) => string;
export interface Screen {
  key: string; hash: string; seat: string; rank: number; module: string;
}
export function screens(): Screen[];
export function seatScreens(seat: string): Screen[];
export function grantSeatKeys(): string[];
export function skeletonFindings(): string[];
