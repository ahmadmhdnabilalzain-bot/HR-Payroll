/**
 * Real screens of the product, captured from the repository's own web
 * demo by scripts/capture-product.mjs (fictional sample data, nothing
 * drawn or retouched). Only modules the inventory marks as built have
 * one; the others show no screen.
 */
import data from "../data/screens.json";

export type ScreenId = keyof typeof data.screens;

export const SCREEN_SIZE = { width: data.width, height: data.height } as const;

export function hasScreen(id: string): id is ScreenId {
  return id in data.screens;
}

export function screen(id: ScreenId, lang: "en" | "ar") {
  const [small, large] = data.widths;
  const base = `/product/${id}-${lang}`;
  return {
    title: data.screens[id].title[lang],
    route: data.screens[id].route,
    avif: `${base}-${small}.avif ${small}w, ${base}-${large}.avif ${large}w`,
    fallback: `${base}-${small}.webp`,
  };
}
