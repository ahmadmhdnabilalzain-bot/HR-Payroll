/**
 * Who may open bulk settlements and resettlement runs: HR and the
 * General Manager. The IT manager, a manager, an employee and the
 * chairman's read-only board see nothing here: no settlement, no
 * amount. HR books and records; the General Manager signs off.
 */
export interface Session { role: string; readOnly: boolean }

export const mayView = (s: Session): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm");

export const isHr = (s: Session): boolean => !s.readOnly &&
  s.role === "hr";

export const isGm = (s: Session): boolean => !s.readOnly &&
  s.role === "gm";
