"use client";

import { FeatureGate } from "@/components/FeatureGate";
import { SubNav } from "@/components/SubNav";
import { FACTORY_SECTION_GROUPS, FactorySection } from "../navigation";
import { useFactorySection } from "../useFactorySection";

/** O menu interno da fábrica, igual ao de Configurações. */
export function FactorySectionNav() {
  const { basePath } = useFactorySection();

  const renderItem = (section: FactorySection) => {
    const item = (
      <SubNav.Item
        key={section.segment}
        href={`${basePath}/${section.segment}`}
        icon={section.icon}
        data-tour-route={section.tourRoute}
      >
        {section.label}
      </SubNav.Item>
    );
    return section.feature ? (
      <FeatureGate key={section.segment} feature={section.feature}>
        {item}
      </FeatureGate>
    ) : (
      item
    );
  };

  return (
    <SubNav.Root aria-label="Menu da fábrica" data-tour="factory-menu">
      {FACTORY_SECTION_GROUPS.map((group) => (
        <SubNav.Group key={group.label ?? "main"} label={group.label}>
          {group.sections.map(renderItem)}
        </SubNav.Group>
      ))}
    </SubNav.Root>
  );
}
