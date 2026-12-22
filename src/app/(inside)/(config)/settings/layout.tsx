import { UserData } from "@/app/(auth)/login/interface";
import { SubNavLayout } from "@/components/SubNavLayout";
import { getServerCookie } from "@/utils/cookies/serverCookie";

import { SettingsNav } from "./_components/SettingsNav";

/**
 * A área de Configurações: o menu interno de um lado, a tela do outro. Na
 * sidebar ela é um item só — as telas (Empresa, Plano, Pessoas, Catálogos,
 * Configuração inicial) se escolhem aqui.
 *
 * O papel vem do cookie, lido no servidor: o menu nasce já recortado, sem
 * itens que somem depois da hidratação. É leitura local, não ida ao backend,
 * então não atrasa a tela (ver o layout de `(inside)`).
 */
export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const userData = await getServerCookie<UserData>("userData");
  return (
    <SubNavLayout nav={<SettingsNav role={userData?.role} />}>
      {children}
    </SubNavLayout>
  );
}
