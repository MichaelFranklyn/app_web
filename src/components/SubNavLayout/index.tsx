import React from "react";

interface Props {
  /** O menu da área: um `SubNav`. */
  nav: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Área com menu interno (Configurações, a fábrica, o cliente): o menu de um lado, a
 * tela do outro. No celular e no tablet o menu vira a faixa em cima da tela.
 *
 * Fora do `SubNav` porque ele é client, e os layouts que usam isto são server.
 */
export function SubNavLayout({ nav, children }: Props) {
  return (
    // Sem gap: cada tela traz o próprio respiro (`PageContent`), e o menu se
    // alinha a ele — no desktop, o mesmo topo do título da tela.
    <div className="desktop:grid-cols-[240px_minmax(0,1fr)] grid grid-cols-1">
      <aside className="desktop:sticky desktop:top-0 desktop:self-start desktop:py-[28px] desktop:pl-32 min-w-0">
        {nav}
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
