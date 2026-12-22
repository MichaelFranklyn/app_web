import { cn } from "@/lib/utils";
import React from "react";
import { sidebarRootStyles } from "./style";

type SidebarRootProps = React.HTMLAttributes<HTMLElement>;

/**
 * No menu, um clique basta. Ao recolher ou expandir, o que está sob o cursor
 * muda; quem clica duas vezes desfazia a ação ou caía no item que apareceu ali.
 */
const ignoreRepeatedClick = (event: React.MouseEvent) => {
  if (event.detail < 2) return;
  event.preventDefault();
  event.stopPropagation();
};

export const Root = React.forwardRef<HTMLElement, SidebarRootProps>(
  ({ className, ...props }, ref) => (
    <aside
      ref={ref}
      onClickCapture={ignoreRepeatedClick}
      className={cn(sidebarRootStyles.root, className)}
      {...props}
    />
  )
);

Root.displayName = "Sidebar.Root";
