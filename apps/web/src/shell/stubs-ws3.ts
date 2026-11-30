import { createElement, type ReactNode } from "react";

/**
 * Stand-ins for what workstream 2 exports from src/shell (Drawer,
 * EverydayTiles, Ask), so workstream 3 builds against the names. The
 * merge resolves these imports to the real components; nothing else in
 * this file is used.
 */
export function Drawer(p: { open: boolean; onClose(): void;
  title: string; children: ReactNode }): ReactNode {
  if (!p.open) return null;
  return createElement("aside", { role: "dialog", "aria-label": p.title,
    style: { position: "fixed", insetBlock: 0, insetInlineEnd: 0,
      inlineSize: "min(420px, 100vw)", zIndex: 40, overflow: "auto",
      padding: 24, background: "var(--color-surface)",
      borderInlineStart: "1px solid var(--color-divider-strong)" } },
  createElement("button", { type: "button", onClick: p.onClose },
    "Close"), createElement("h2", null, p.title), p.children);
}

export interface EverydayTile { id: string; label: string; href: string }

export function EverydayTiles(p: { tiles: EverydayTile[] }): ReactNode {
  return createElement("ul", { style: { display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)", gap: 8, margin: 0, padding: 0,
    listStyle: "none" } }, p.tiles.map((x) => createElement("li",
    { key: x.id }, createElement("a", { href: x.href,
      style: { display: "block", minBlockSize: 44, padding: 12,
        border: "1px solid var(--color-divider-strong)" } }, x.label))));
}

export function Ask(p: { placeholder: string }): ReactNode {
  return createElement("input", { type: "search", "aria-label":
    p.placeholder, placeholder: p.placeholder,
  style: { inlineSize: "100%", minBlockSize: 44 } });
}
