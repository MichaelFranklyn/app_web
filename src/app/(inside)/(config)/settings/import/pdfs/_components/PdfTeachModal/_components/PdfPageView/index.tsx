"use client";

import { Button } from "@/components/Button";
import { DocumentPage } from "@/components/DocumentPage";
import { Pagination } from "@/components/Pagination";
import { PHONE_QUERY } from "@/hooks/useIsPhone";
import { ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { PdfFilePage, PdfPageWord, PdfTeachMarks } from "../../interface";
import { PdfTeachStep, sameWord, touchZoom, wordBox } from "../../utils";

interface Props {
  page: PdfFilePage;
  steps: PdfTeachStep[];
  marks: PdfTeachMarks;
  /** Sem passo aberto, a página só mostra o que foi apontado. */
  isPicking: boolean;
  /** O nome do passo aberto: vai no rótulo de cada palavra ("Marcar 573 como…"). */
  pickLabel: string | null;
  /** A palavra que bate com o que o sistema leu no passo aberto: o PDF rola até ela. */
  candidate: PdfPageWord | null;
  onPick: (word: PdfPageWord) => void;
  onPageChange: (page: number) => void;
}

/**
 * A página do PDF com as palavras de número clicáveis por cima. As caixas
 * ficam em % da página, então acompanham o "Aumentar". A palavra apontada
 * ganha a etiqueta do campo — a pessoa vê o que já ensinou sem ler a lista.
 */
export function PdfPageView({
  page,
  steps,
  marks,
  isPicking,
  pickLabel,
  candidate,
  onPick,
  onPageChange,
}: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  // No celular a página abre ampliada: na largura do aparelho a palavra
  // impressa tinha 10px de altura — menor que a ponta do dedo.
  const [zoomed, setZoomed] = useState(
    () =>
      typeof window !== "undefined" && window.matchMedia(PHONE_QUERY).matches
  );
  const [boxWidth, setBoxWidth] = useState(0);
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(() => setBoxWidth(box.clientWidth));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  const zoom = zoomed ? touchZoom(page, boxWidth) : 1;

  // Abriu um passo (ou ampliou): o PDF rola até o valor que o sistema leu,
  // no meio da caixa — só a caixa rola, o modal fica parado.
  const candidateKey = candidate ? `${candidate.left}-${candidate.top}` : null;
  useEffect(() => {
    const box = boxRef.current;
    if (!box || !candidateKey) return;
    const target = box.querySelector<HTMLElement>(
      `[data-word="${candidateKey}"]`
    );
    if (!target) return;
    box.scrollTo({
      left: target.offsetLeft + target.offsetWidth / 2 - box.clientWidth / 2,
      top: target.offsetTop + target.offsetHeight / 2 - box.clientHeight / 2,
      behavior: "smooth",
    });
  }, [candidateKey, zoom, page.page]);
  /** O passo apontado nesta palavra, com o número dele na lista ao lado. */
  const stepOf = (word: PdfPageWord) => {
    const index = steps.findIndex((step) => {
      const mark = marks[step.field];
      return mark && mark.page === page.page && sameWord(mark.word, word);
    });
    return index < 0 ? null : { tag: steps[index].tag, number: index + 1 };
  };

  return (
    <div className="desktop:col-start-1 desktop:row-start-1 flex min-h-0 min-w-0 flex-1 flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-8">
        <Pagination.Smart
          currentPage={page.page + 1}
          totalPages={page.pageCount}
          onPageChange={(next) => onPageChange(next - 1)}
        />
        <Button.Root
          appearance="outline"
          color="neutral"
          size="sm"
          className="ml-auto"
          aria-pressed={zoomed}
          onClick={() => setZoomed((value) => !value)}
        >
          <Button.Icon icon={zoomed ? ZoomOut : ZoomIn} />
          <Button.Title>{zoomed ? "Diminuir" : "Aumentar"}</Button.Title>
        </Button.Root>
      </div>
      {/* A página rola sozinha e ocupa a altura que sobra na coluna — o
          corpo do modal não rola, então nunca há duas rolagens uma dentro
          da outra. */}
      <DocumentPage.Root
        ref={boxRef}
        className="max-desktop:min-h-[240px] min-h-0 flex-1"
      >
        <DocumentPage.Sheet zoom={zoom}>
          <DocumentPage.Image
            src={page.image}
            alt={`Página ${page.page + 1} do PDF`}
          />
          {page.words.map((word) => {
            const marked = stepOf(word);
            const tag = marked?.tag;
            const key = `${word.left}-${word.top}`;
            const label = tag
              ? `${word.text} (marcado como ${tag})`
              : pickLabel
                ? `Marcar ${word.text} como ${pickLabel}`
                : word.text;
            return (
              <DocumentPage.Hotspot
                key={key}
                data-word={key}
                box={wordBox(word, page)}
                state={tag ? "marked" : isPicking ? "picking" : "idle"}
                badge={marked?.number}
                aria-label={label}
                onClick={() => onPick(word)}
              />
            );
          })}
        </DocumentPage.Sheet>
      </DocumentPage.Root>
    </div>
  );
}
