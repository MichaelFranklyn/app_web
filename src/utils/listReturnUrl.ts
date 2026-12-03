/**
 * A última URL (com filtros, busca, página e ordenação) de cada tela, por aba.
 *
 * Os filtros das listas moram na URL, escritos por `replaceState`. O "voltar"
 * do navegador os preserva, mas um link para a raiz da lista — o "Pedidos" do
 * breadcrumb no detalhe do pedido — abria a lista zerada, e quem tinha filtrado
 * por fábrica e mês perdia o recorte a cada pedido que abria.
 *
 * `sessionStorage`, e não `localStorage`: o recorte vale para a aba em uso,
 * como o histórico do navegador. Uma aba nova (ou o menu lateral) abre a lista
 * limpa.
 */
const KEY_PREFIX = "list_url:";

/** Guarda a URL atual de `pathname`; sem query, esquece (a lista está limpa). */
export const rememberListUrl = (pathname: string, query: string): void => {
  try {
    if (query)
      sessionStorage.setItem(KEY_PREFIX + pathname, `${pathname}?${query}`);
    else sessionStorage.removeItem(KEY_PREFIX + pathname);
  } catch {
    // Storage bloqueado (modo privado, cota): o link segue para a lista limpa.
  }
};

/**
 * O destino de um link de volta: a última URL da lista se o `href` aponta para
 * a raiz dela (sem query própria); senão o próprio `href`. Link com query
 * explícita (ex.: `/goals?month=…`) é escolha de quem o escreveu e fica.
 */
export const recallListUrl = (href: string): string => {
  if (href.includes("?") || href.includes("#")) return href;
  try {
    return sessionStorage.getItem(KEY_PREFIX + href) ?? href;
  } catch {
    return href;
  }
};
