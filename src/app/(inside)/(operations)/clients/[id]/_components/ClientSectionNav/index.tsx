"use client";

import { FeatureGate } from "@/components/FeatureGate";
import { SubNav } from "@/components/SubNav";
import { CLIENT_SECTION_GROUPS, ClientSectionGroup } from "../navigation";

interface Props {
  /** `/clients/[id]` deste cliente. */
  basePath: string;
}

/** O menu interno do cliente, igual ao da fábrica e ao de Configurações. */
export function ClientSectionNav({ basePath }: Props) {
  const renderGroup = (group: ClientSectionGroup) => {
    const key = group.label ?? "main";
    const content = (
      <SubNav.Group key={key} label={group.label}>
        {group.sections.map(({ segment, label, icon }) => (
          <SubNav.Item
            key={segment}
            href={`${basePath}/${segment}`}
            icon={icon}
          >
            {label}
          </SubNav.Item>
        ))}
      </SubNav.Group>
    );
    return group.feature ? (
      <FeatureGate key={key} feature={group.feature}>
        {content}
      </FeatureGate>
    ) : (
      content
    );
  };

  return (
    <SubNav.Root aria-label="Menu do cliente" data-tour="client-menu">
      {CLIENT_SECTION_GROUPS.map(renderGroup)}
    </SubNav.Root>
  );
}
