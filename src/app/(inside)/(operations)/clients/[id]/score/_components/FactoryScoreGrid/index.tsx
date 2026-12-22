"use client";
import { Button } from "@/components/Button";

import { EmptyState } from "@/components/EmptyState";
import { isUrgent } from "@/utils/score";
import { Factory } from "lucide-react";
import { useState } from "react";
import { FactoryVisitScore } from "../../../interface";
import { FactoryScoreCard } from "../FactoryScoreCard";

interface Props {
  scores: FactoryVisitScore[];
  onSelect: (score: FactoryVisitScore) => void;
}

// Um cliente costuma ter dezenas de fábricas. Mostrar todas de uma vez esconde
// as que pedem ação, então as tranquilas ficam atrás de um botão.
const COLLAPSED_CALM = 3;

/** As fábricas do cliente, da mais urgente para a mais tranquila. */
export function FactoryScoreGrid({ scores, onSelect }: Props) {
  const [expanded, setExpanded] = useState(false);

  if (scores.length === 0) {
    return (
      <EmptyState.Root>
        <EmptyState.Icon>
          <Factory />
        </EmptyState.Icon>
        <EmptyState.Title>Sem score por fábrica</EmptyState.Title>
        <EmptyState.Description>
          Nenhuma fábrica deste cliente tem score calculado ainda.
        </EmptyState.Description>
      </EmptyState.Root>
    );
  }

  const urgent = scores.filter((s) => isUrgent(parseFloat(s.scoreTotal) || 0));
  const calm = scores.filter((s) => !isUrgent(parseFloat(s.scoreTotal) || 0));
  const visibleCalm = expanded ? calm : calm.slice(0, COLLAPSED_CALM);
  const hidden = calm.length - visibleCalm.length;

  return (
    <div className="flex flex-col gap-16">
      <div className="@container">
        <div className="desktop:grid-cols-3 desktop:@max-[800px]:grid-cols-2 tablet:grid-cols-2 grid grid-cols-1 gap-12">
          {[...urgent, ...visibleCalm].map((score) => (
            <FactoryScoreCard
              key={score.clientFactoryLink?.id ?? score.scoreDate}
              score={score}
              onSelect={onSelect}
            />
          ))}
        </div>
      </div>

      {hidden > 0 && (
        <Button.Root
          appearance="ghost"
          color="neutral"
          size="sm"
          className="self-center"
          onClick={() => setExpanded(true)}
        >
          <Button.Title>
            Ver todas as fábricas ({hidden} sem urgência)
          </Button.Title>
        </Button.Root>
      )}
    </div>
  );
}
