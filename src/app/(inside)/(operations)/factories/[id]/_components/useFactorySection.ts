"use client";

import { useParams, usePathname } from "next/navigation";
import { getActiveSection, isSectionRoot } from "./navigation";

/**
 * Onde a pessoa está dentro da fábrica. Lê só o endereço, então vale também
 * enquanto os dados da fábrica ainda carregam.
 */
export function useFactorySection() {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const basePath = `/factories/${id}`;

  return {
    basePath,
    section: getActiveSection(pathname, basePath),
    isRoot: isSectionRoot(pathname, basePath),
  };
}
