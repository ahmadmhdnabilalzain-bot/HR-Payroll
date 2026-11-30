/**
 * Who may open what. Anyone but the chairman's read-only board may turn
 * notices on for their own phone (the IT manager too: a notice holds no
 * pay). HR and the General Manager set the channel, send a test notice
 * and read the delivery log; the IT manager and the board do not.
 */
export interface Session {
  role: string;
  readOnly: boolean;
}

export const mayOptIn = (s: Session): boolean => !s.readOnly;

export const mayWork = (s: Session): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm");
