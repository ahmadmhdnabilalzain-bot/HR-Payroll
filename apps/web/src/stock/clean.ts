/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;

/** Text a person typed, with control and direction marks taken out. */
export const clean = (t: string, max: number): string =>
  t.replace(CLEAN, " ").trim().slice(0, max);
