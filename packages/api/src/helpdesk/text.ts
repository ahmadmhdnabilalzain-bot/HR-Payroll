/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;
const BODY = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f‪-‮⁦-⁩]/g;

/** Text a person typed: control and direction marks out, trimmed. */
export const clean = (t: string, max: number): string =>
  String(t).replace(CLEAN, " ").trim().slice(0, max);

/** Free text with line breaks kept (replies, notes, bodies). */
export const cleanBody = (t: string, max: number): string =>
  String(t).replace(BODY, " ").replace(/\r\n?/g, "\n").trim()
    .slice(0, max);
