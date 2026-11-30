import { createContext, useContext } from "react";
import type { MobileApi } from "../core/api";
import type { Cache } from "../core/cache";
import type { Clock } from "../core/clock";
import type { BiometricPort, PushPort } from "../core/ports";
import type { Settings } from "../core/settings";
import type { Locale } from "../core/views";
import type { Route } from "./nav";

export interface Navigation {
  route: Route;
  canGoBack: boolean;
  push(route: Route): void;
  pop(): void;
  replaceRoot(route: Route): void;
}

export interface AppValue {
  api: MobileApi;
  clock: Clock;
  cache: Cache;
  push: PushPort;
  biometric: BiometricPort;
  settings: Settings;
  updateSettings(patch: Partial<Settings>): void;
  /** The signed-in person, or null on the sign-in screen. */
  personId: string | null;
  signIn(personId: string): void;
  signOut(): void;
  locale: Locale;
  nav: Navigation;
}

export const AppContext = createContext<AppValue | null>(null);

export function useApp(): AppValue {
  const v = useContext(AppContext);
  if (v === null) throw new Error("useApp outside AppContext");
  return v;
}

/** The signed-in person; throws on screens that need one. */
export function usePersonId(): string {
  const { personId } = useApp();
  if (personId === null) throw new Error("no person is signed in");
  return personId;
}

export const useNav = (): Navigation => useApp().nav;

/** The Hide amounts setting. */
export const useAmountsHidden = (): boolean =>
  useApp().settings.hideAmounts;
