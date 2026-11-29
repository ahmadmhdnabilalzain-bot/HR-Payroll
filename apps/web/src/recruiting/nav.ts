import { hrefOf } from "../demo/route";

/** Where the recruiting screens live: `#/people/recruiting/<screen>`. */
export const hubHref = (): string => hrefOf("people", "recruiting");

export const screenHref = (screen: string, ...rest: string[]): string =>
  hrefOf("people", "recruiting", screen, ...rest);
