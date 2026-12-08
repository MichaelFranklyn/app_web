"use client";

import { cn } from "@/lib/utils";
import React from "react";

/**
 * A imagem de uma página (PDF renderizado, foto de documento) com áreas
 * clicáveis por cima — "aponte onde fica". As áreas ficam em % da página,
 * então acompanham o zoom. Quem decide o que é cada área é a tela; a peça só
 * dá a moldura que rola, a folha, a imagem e o desenho de cada área.
 */

/** A moldura que rola: só ela rola, a tela em volta fica parada. */
const Root = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "overflow-auto overscroll-contain rounded-(--r-md) border border-(--border) bg-white",
      className
    )}
    {...props}
  />
));
Root.displayName = "DocumentPage.Root";

interface SheetProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 1 = a largura da moldura; 2 = o dobro (a moldura rola de lado). */
  zoom?: number;
}

/** A folha: a imagem e as áreas, na mesma escala. */
const Sheet = ({ zoom = 1, className, style, ...props }: SheetProps) => (
  <div
    className={cn("relative", className)}
    style={{ ...style, width: `${zoom * 100}%` }}
    {...props}
  />
);

interface ImageProps {
  /** URL ou data URL da página já renderizada. */
  src: string;
  alt: string;
}

/**
 * A imagem da página. `<img>` e não next/image: a página chega como data URL
 * renderizada no servidor, que o next/image não otimiza.
 */
const Image = ({ src, alt }: ImageProps) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src={src}
    alt={alt}
    className="block h-auto w-full select-none"
    draggable={false}
  />
);

/** Posição em % da página. */
export interface DocumentPageBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface HotspotProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> {
  box: DocumentPageBox;
  /**
   * `idle`: só leitura (nada aberto para apontar). `picking`: dá para
   * escolher — fundo leve que diz "clique aqui", contorno no hover e no foco.
   * `marked`: já apontada — contorno cheio.
   */
  state: "idle" | "picking" | "marked";
  /** Número no canto (o passo que esta área responde). */
  badge?: number;
}

/**
 * Uma área clicável. Ganha 3px de folga em volta: a palavra impressa é
 * pequena para quem tem a mão menos firme. O número fica no canto, fora do
 * texto: uma etiqueta por extenso cobriria justo o que a pessoa lê para
 * conferir — o nome vai no `aria-label`.
 */
const Hotspot = ({ box, state, badge, className, ...props }: HotspotProps) => (
  <button
    type="button"
    className={cn(
      "absolute rounded-(--r-xs) outline-none",
      state === "marked" && "shadow-[0_0_0_2px_var(--amber)]",
      state === "picking" &&
        "cursor-pointer bg-(--amber-bg) hover:shadow-[0_0_0_2px_var(--amber)] focus-visible:shadow-[0_0_0_2px_var(--amber)]",
      className
    )}
    style={{
      left: `calc(${box.left}% - 3px)`,
      top: `calc(${box.top}% - 3px)`,
      width: `calc(${box.width}% + 6px)`,
      height: `calc(${box.height}% + 6px)`,
    }}
    disabled={state === "idle"}
    {...props}
  >
    {badge != null && (
      <span
        aria-hidden
        className="pointer-events-none absolute -top-8 -left-8 flex size-16 items-center justify-center rounded-full bg-(--amber) text-[10px] leading-none font-semibold text-(--color-on-action)"
      >
        {badge}
      </span>
    )}
  </button>
);

export const DocumentPage = { Root, Sheet, Image, Hotspot };
