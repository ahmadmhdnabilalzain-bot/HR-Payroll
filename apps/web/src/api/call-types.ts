import type { ApiMethod } from "./client";
import type { WireRequest } from "./transport";

/** The helpers `buildClient` hands each group of methods. */
export type ApiCall = <T>(m: ApiMethod, req?: WireRequest) => Promise<T>;
export type ApiItems = <T>(m: ApiMethod, req?: WireRequest) =>
  Promise<T[]>;
export type ApiById = (id: string) => WireRequest;
