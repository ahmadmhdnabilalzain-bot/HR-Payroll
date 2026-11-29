import type { AnchorHTMLAttributes, ReactNode } from "react";
import { type ItemKind, itemHref } from "./href";

export interface ItemLinkProps extends
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  type: ItemKind;
  id: string;
  children?: ReactNode;
}

/** A link to an item page. Same look as any link around it. */
export function ItemLink({ type, id, children, ...rest }: ItemLinkProps) {
  return <a {...rest} href={itemHref(type, id)}>{children}</a>;
}
