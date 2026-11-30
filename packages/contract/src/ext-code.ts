import { z } from "zod";

/**
 * The client's own GL code (`ext_code`). The same rule as the SQL
 * CHECK in migration 2020 (`ledger_ext_map_ext_code_safe` and
 * `gl_batch_lines_ext_code_safe`), so a bad code is a 400 here and
 * never a database error: no leading formula character (= + - @, their
 * full-width forms, tab, CR, LF, a space) and no control character
 * anywhere. A blank code is allowed (it means "not mapped yet").
 */
export const EXT_CODE_MAX = 40;

const LEADING = /^[\t\r\n =+@\-＝＋－＠]/u;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/u;

/** True when the text may be stored as an ext code. */
export const isSafeExtCode = (s: string): boolean =>
  s.length <= EXT_CODE_MAX && !LEADING.test(s) && !CONTROL.test(s);

export const extCodeSchema = z.string().max(EXT_CODE_MAX)
  .refine((s) => !LEADING.test(s) && !CONTROL.test(s),
    { message: "ext code must not start like a formula or hold a " +
      "control character" });
