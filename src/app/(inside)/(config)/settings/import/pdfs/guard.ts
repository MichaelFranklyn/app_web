import { requireAdminPage } from "@/utils/auth/roleGuard";

/**
 * A trava das três telas dos PDFs (lista, lote novo e lote aberto): só admin,
 * como o histórico pela planilha, porque os PDFs viram os mesmos pedidos.
 *
 * Não espera a configuração inicial: uma fábrica sem prazo, vendedor ou tabela
 * não segura o lote das outras. O backend resolve pedido a pedido (cadastra o
 * prazo e o produto que faltam, libera a fábrica ao vendedor) e só recusa a
 * fábrica que a empresa não representa.
 */
export async function requirePdfImportPage() {
  await requireAdminPage("/profile");
}
