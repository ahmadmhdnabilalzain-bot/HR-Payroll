/**
 * Who may open the notice channels. HR and the General Manager set the
 * company switch, the routing, send notices and read the log. Anyone but
 * the chairman's read-only board may turn a connector on for their own
 * use (the IT manager too: a notice holds no pay, but the IT manager does
 * not work the company's notices).
 */
export interface Session {
  role: string;
  readOnly: boolean;
}

export const mayWork = (s: Session): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm");

export const mayOptIn = (s: Session): boolean => !s.readOnly &&
  s.role !== "it";
