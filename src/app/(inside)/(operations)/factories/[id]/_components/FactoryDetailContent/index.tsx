import { executeServerQueries } from "@/services/graphql/getDataServer";
import { ReactNode } from "react";
import { revalidateFactoryDetail } from "../../actions";
import { COMPANY_FACTORY_DETAIL_QUERY } from "../../gql";
import { CompanyFactoryDetail } from "../../interface";
import { FactoryDetailShell } from "../FactoryDetailShell";
import { FactoryNotFound } from "../FactoryNotFound";

interface QueryResult {
  company_factory_detail: CompanyFactoryDetail | null;
}

interface Props {
  id: string;
  children: ReactNode;
}

export async function FactoryDetailContent({ id, children }: Props) {
  const { company_factory_detail: cf } =
    await executeServerQueries<QueryResult>({
      company_factory_detail: {
        query: COMPANY_FACTORY_DETAIL_QUERY,
        variables: { id },
        cache: { tags: [`company_factory:${id}`] },
      },
    });

  if (!cf) return <FactoryNotFound />;

  const onRefetch = async () => {
    "use server";
    await revalidateFactoryDetail(id);
  };

  return (
    <FactoryDetailShell companyFactory={cf} onRefetch={onRefetch}>
      {children}
    </FactoryDetailShell>
  );
}
