import { PanelHeader } from "@/components/PanelHeader";
import { PAGE_HEADING } from "@/utils/modules";
import { FactoryBreadcrumb } from "../../../_components/FactoryBreadcrumb";

interface Props {
  crumb: string;
  title: string;
  description: string;
}

export function PriceListImportHeader({ crumb, title, description }: Props) {
  return (
    <div className="flex flex-col gap-8">
      <FactoryBreadcrumb current={crumb} />
      <PanelHeader.Root>
        <PanelHeader.Top>
          <PanelHeader.Left>
            <PanelHeader.Heading {...PAGE_HEADING.import}>
              {title}
            </PanelHeader.Heading>
            <PanelHeader.Description>{description}</PanelHeader.Description>
          </PanelHeader.Left>
        </PanelHeader.Top>
      </PanelHeader.Root>
    </div>
  );
}
