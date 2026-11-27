import type { AnchorHTMLAttributes, ReactNode } from "react";
import { itemHref, type ItemType } from "./link";
import s from "./link.module.css";

export interface ItemLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  type: ItemType;
  id: string;
  children: ReactNode;
  /** The link covers its row (use only on a row with no button). */
  stretch?: boolean;
}

/**
 * A link to an item's own page (`#/item/<type>/<id>`). Use it for every
 * row, tile, chip, notification and task that names one thing, so a
 * click always opens the root: what it is, why, how to fix it and its
 * history. It is a plain anchor: style it with `className`.
 */
export function ItemLink({ type, id, children, className, stretch,
  ...rest }: ItemLinkProps) {
  return (
    <a {...rest} className={`${s.link} ${stretch === true ? s.stretch : ""} ${
        className ?? ""}`}
      href={itemHref(type, id)} data-item={`${type}/${id}`}>
      {children}
    </a>
  );
}
