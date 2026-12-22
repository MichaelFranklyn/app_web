"use client";

import { Badge } from "@/components/Badges";
import { DocumentNumber } from "@/components/DocumentNumber";
import { PanelHeader } from "@/components/PanelHeader";
import { factoryName } from "@/utils/company";
import { isContractExpired } from "../../../utils";
import { useFactoryDetail } from "../../context";
import { FactoryBreadcrumb } from "../FactoryBreadcrumb";
import { useFactorySection } from "../useFactorySection";
import { EditCompanyFactoryModal } from "./EditCompanyFactoryModal";
import { FactoryMoreMenu } from "./FactoryMoreMenu";

/**
 * Trilha e título da seção aberta. Some dentro de um recurso (um produto, uma
 * tabela, a importação), que tem cabeçalho próprio. Editar e excluir a fábrica
 * ficam só na Visão geral, onde estão os dados que eles mudam.
 */
export function FactorySectionHeader() {
  const { companyFactory } = useFactoryDetail();
  const { section, isRoot } = useFactorySection();

  if (!section || !isRoot) return null;

  const { factory } = companyFactory;
  const name = factoryName(factory);
  const isOverview = section.segment === "overview";
  const isActive = !factory.deletedAt;
  const place = [factory.addressCity, factory.addressState]
    .filter(Boolean)
    .join(" / ");

  return (
    <div className="flex flex-col gap-8">
      <FactoryBreadcrumb />
      <PanelHeader.Root>
        <PanelHeader.Top>
          <PanelHeader.Left>
            <PanelHeader.Heading icon={section.icon}>
              {section.label}
            </PanelHeader.Heading>
            <PanelHeader.Description>
              {isOverview ? (
                <>
                  {[name, place].filter(Boolean).join(" · ")} · CNPJ{" "}
                  <DocumentNumber value={factory.cnpj} />
                </>
              ) : (
                section.description
              )}
            </PanelHeader.Description>
            {isOverview && (
              <PanelHeader.Tags>
                <Badge.Root
                  color={isActive ? "green" : "red"}
                  appearance="tinted"
                  size="sm"
                >
                  <Badge.Text>{isActive ? "Ativa" : "Inativa"}</Badge.Text>
                </Badge.Root>
                {isContractExpired(companyFactory.contractEnd) && (
                  <Badge.Root color="red" appearance="solid" size="sm">
                    <Badge.Text>Contrato expirado</Badge.Text>
                  </Badge.Root>
                )}
                <PanelHeader.Actions data-tour="factory-detail-actions">
                  <EditCompanyFactoryModal />
                  <FactoryMoreMenu
                    companyFactoryId={companyFactory.id}
                    factoryName={name}
                  />
                </PanelHeader.Actions>
              </PanelHeader.Tags>
            )}
          </PanelHeader.Left>
        </PanelHeader.Top>
      </PanelHeader.Root>
    </div>
  );
}
