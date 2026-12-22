"use client";

import { Breadcrumb } from "@/components/Breadcrumb";
import { factoryName } from "@/utils/company";
import { useFactoryDetail } from "../../context";
import { useFactorySection } from "../useFactorySection";

interface Props {
  /** O recurso aberto dentro da seção (nome do produto, da tabela…). */
  current?: string;
}

/** Trilha de toda tela da fábrica: Fábricas › a fábrica › a seção › o recurso. */
export function FactoryBreadcrumb({ current }: Props) {
  const { companyFactory } = useFactoryDetail();
  const { basePath, section } = useFactorySection();

  return (
    <Breadcrumb.Root>
      <Breadcrumb.Item href="/factories">Fábricas</Breadcrumb.Item>
      <Breadcrumb.Separator />
      <Breadcrumb.Item href={section ? `${basePath}/overview` : undefined}>
        {factoryName(companyFactory.factory)}
      </Breadcrumb.Item>
      {section && (
        <>
          <Breadcrumb.Separator />
          <Breadcrumb.Item
            href={current ? `${basePath}/${section.segment}` : undefined}
          >
            {section.label}
          </Breadcrumb.Item>
        </>
      )}
      {current && (
        <>
          <Breadcrumb.Separator />
          <Breadcrumb.Item>{current}</Breadcrumb.Item>
        </>
      )}
    </Breadcrumb.Root>
  );
}
