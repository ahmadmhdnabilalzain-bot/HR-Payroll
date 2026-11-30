/**
 * Who opens the gratuity liability page: HR and the General manager
 * (the IT manager sees no pay; the chairman's read-only board sees
 * nothing here). Only the General manager changes the posting setting.
 */
export interface Session {
  role: string;
  readOnly: boolean;
}

export const mayRead = (s: Session): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm");

export const mayChange = (s: Session): boolean => !s.readOnly &&
  s.role === "gm";
