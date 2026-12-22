"use client";

import { EmptyState } from "@/components/EmptyState";
import { Factory } from "lucide-react";

/** Endereço de fábrica que não existe ou não é da empresa. */
export function FactoryNotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-32 py-[28px]">
      <EmptyState.Root className="max-w-105">
        <EmptyState.Icon>
          <Factory />
        </EmptyState.Icon>
        <EmptyState.Title>Fábrica não encontrada</EmptyState.Title>
        <EmptyState.Description>
          A fábrica que você procura não existe ou não está vinculada à sua
          empresa.
        </EmptyState.Description>
      </EmptyState.Root>
    </div>
  );
}
