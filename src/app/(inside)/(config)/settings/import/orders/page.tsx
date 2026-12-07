import { requireAdminPage } from "@/utils/auth/roleGuard";

import OrderHistoryImportContent from "./content";

const Page = async () => {
  // Sem esperar a configuração inicial: uma fábrica pendente não segura o
  // histórico das outras (ver `pdfs/guard.ts`).
  await requireAdminPage("/profile");
  return <OrderHistoryImportContent />;
};

export default Page;
