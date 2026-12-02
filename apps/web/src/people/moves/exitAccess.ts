/**
 * Who may start a leaver's exit from the People screens: the seats that
 * already open the Resignations screen (HR and the General manager), and
 * only when the view is not read only. Nothing wider: the links below
 * open the existing flow, and that flow checks its own rules.
 */
export function mayStartExit(role: string, readOnly: boolean): boolean {
  return (role === "hr" || role === "gm") && !readOnly;
}

/** A person who can still leave: employed, not yet left or joining. */
export function canBeEnded(status: string): boolean {
  return status === "active" || status === "probation";
}
