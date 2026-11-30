/**
 * Who may work in Manufacturing. HR and the General manager do, the same
 * as Stock. The IT manager, a manager, an employee and the chairman's
 * read-only board see nothing here: a part's cost and a production
 * order's value are company figures. The check lives here and nowhere
 * else, so a route guard and a reducer can never disagree.
 */
export interface Seat {
  role: "hr" | "gm" | "manager" | "employee" | "it";
  readOnly: boolean;
}

export const seatOfState = (s: { role: Seat["role"];
  readOnly: boolean }): Seat => ({ role: s.role, readOnly: s.readOnly });

/** May the seat open the Manufacturing pages? */
export const mayView = (s: Seat): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm");

/** May the seat add parts, raise orders and record shop-floor steps? */
export const mayWork = (s: Seat): boolean => mayView(s);
