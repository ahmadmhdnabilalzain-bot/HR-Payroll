import * as Linking from "expo-linking";

/**
 * Calls back with every URL the app is opened with: the one that
 * launched it, and each later one. Returns the unsubscribe function.
 */
export function subscribeLinks(onUrl: (url: string) => void): () => void {
  let alive = true;
  Linking.getInitialURL().then(
    (url) => { if (alive && url !== null) onUrl(url); },
    (e: unknown) => console.warn("initial URL unreadable", e),
  );
  const sub = Linking.addEventListener("url", (e) => onUrl(e.url));
  return () => { alive = false; sub.remove(); };
}
