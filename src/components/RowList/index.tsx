import { cn } from "@/lib/utils";
import NextLink from "next/link";
import React from "react";

const SPACING = {
  sm: "gap-8 [&>li]:pb-8",
  md: "gap-16 [&>li]:pb-16",
} as const;

interface RowListRootProps extends React.HTMLAttributes<HTMLUListElement> {
  /** Respiro entre as linhas (o mesmo em cima e embaixo do traço). */
  spacing?: keyof typeof SPACING;
  /**
   * Com moldura própria, para a lista solta (fora de card): borda e cantos
   * arredondados, e o respiro fica com a linha de dentro (ex.: `SelectableRow`,
   * que pinta o fundo de ponta a ponta).
   */
  framed?: boolean;
  /** Lista numerada (passos): `<ol>` em vez de `<ul>`. */
  ordered?: boolean;
}

/**
 * Lista de linhas separadas por um traço, sem moldura — dentro de um card que
 * já dá a borda. O traço some na última linha.
 */
const Root = ({
  spacing = "sm",
  framed = false,
  ordered = false,
  className,
  ...props
}: RowListRootProps) => {
  const List = ordered ? "ol" : "ul";
  return (
    <List
      className={cn(
        "flex flex-col",
        framed
          ? "overflow-hidden rounded-(--r-md) border border-(--border)"
          : SPACING[spacing],
        className
      )}
      {...props}
    />
  );
};

interface RowListItemProps extends React.LiHTMLAttributes<HTMLLIElement> {
  /**
   * Linha inteira clicável: o conteúdo vai dentro de um link que ocupa a
   * linha e ganha fundo no hover. Sem `href`, a linha é só leitura.
   */
  href?: string;
}

const Item = ({ href, className, children, ...props }: RowListItemProps) => (
  <li
    className={cn(
      "border-b border-(--border) last:border-0 last:pb-0",
      className
    )}
    {...props}
  >
    {href ? (
      <NextLink
        href={href}
        className="-mx-8 block rounded-(--r-sm) px-8 transition-colors hover:bg-(--bg3)"
      >
        {children}
      </NextLink>
    ) : (
      children
    )}
  </li>
);

export const RowList = { Root, Item };
