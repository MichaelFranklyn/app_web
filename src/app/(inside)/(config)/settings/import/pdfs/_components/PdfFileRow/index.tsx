"use client";

import { Alert } from "@/components/Alert";
import { Badge } from "@/components/Badges";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Divider } from "@/components/Divider";
import { DocumentNumber } from "@/components/DocumentNumber";
import { Grid } from "@/components/Grid";
import { Input } from "@/components/Input";
import { Title } from "@/components/Title";
import {
  formatDate,
  getBrtTodayIso,
  parseLocalDate,
  toIsoDate,
} from "@/utils/format/date";
import { formatMoney } from "@/utils/format/masks";
import { plural } from "@/utils/format/plural";
import {
  CheckCircle2,
  Info,
  MousePointerClick,
  RotateCw,
  Trash2,
} from "lucide-react";
import React, { useState } from "react";

import { HistoryOrderStatus, MatchOption } from "../../../interface";
import { STATUS_OPTIONS } from "../../../utils";
import { PdfDefaults, PdfFileOverride, PdfImportFile } from "../../interface";
import {
  fileBadge,
  fileBlocker,
  fileClientDocument,
  fileClientName,
  fileAmounts,
  fileNeedsClient,
  fileOrderDate,
  fileReadingSigns,
  filePaymentTerms,
  filePriceTaxesNote,
  fileSellerId,
  fileStatus,
  paymentTermsHint,
  pickedId,
  toSelect,
} from "../../utils";
import { DeletePdfFileModal } from "../DeletePdfFileModal";
import { PdfClientFields } from "../PdfClientFields";
import { PdfLearnedNotice } from "../PdfLearnedNotice";
import { PdfTeachModal } from "../PdfTeachModal";
import { useConfirmReading } from "./useConfirmReading";
import { useFactoryTermNames } from "./useFactoryTermNames";
import { useTeachPrompt } from "./useTeachPrompt";

interface Props {
  batchId: string;
  /** A fábrica do lote. */
  factoryId: string;
  defaults: PdfDefaults;
  file: PdfImportFile;
  override?: PdfFileOverride;
  onOverride: (change: PdfFileOverride) => void;
  sellerOptions: MatchOption[];
  canResend: boolean;
  onResend: () => void;
  disabled: boolean;
}

/**
 * Um PDF do lote: o que foi lido dele (cliente, pedido, itens) e o que falta
 * acertar antes de importar — o cliente, a data, o vendedor, a situação. O que
 * não tiver acerto sai pela lixeira. Nada vai ao banco antes de importar.
 */
export function PdfFileRow({
  batchId,
  factoryId,
  defaults,
  file,
  override,
  onOverride,
  sellerOptions,
  canResend,
  onResend,
  disabled,
}: Props) {
  const header = file.header;
  const isRead = file.status === "READ";
  const blocker = isRead ? fileBlocker(defaults, file, override) : null;
  // "Lido" em verde num PDF que ainda não entra dizia "pronto" quando não
  // estava (design critique, 07/12/2026): travado, o selo diz o que falta.
  const badge = blocker
    ? { label: "Falta acertar", color: "warning" as const }
    : fileBadge(file);
  const itemCount = file.items?.length ?? 0;
  const stalled = file.status === "PENDING" && file.isStale;
  const needsClient = fileNeedsClient(file);
  const document = fileClientDocument(file, override);
  const clientName = fileClientName(file, override);
  const byCode = file.clientMatchedBy === "FACTORY_CODE";

  const needsDate = isRead && !header?.orderDate;
  const sellers = toSelect(sellerOptions);
  const statuses = toSelect(STATUS_OPTIONS);
  const sellerId = fileSellerId(defaults, file, override);
  const status = fileStatus(defaults, file, override);
  const amount = fileAmounts(file);
  const taxes = amount ? taxesText(amount.ipi, amount.st) : null;
  const paymentTerms = filePaymentTerms(file, override);
  const termsHint = paymentTermsHint(paymentTerms);
  const termNames = useFactoryTermNames(factoryId);
  const termOptions = (
    paymentTerms && !termNames.includes(paymentTerms)
      ? [paymentTerms, ...termNames]
      : termNames
  ).map(toOption);
  // O CNPJ digitado na prévia pode ou não estar na carteira: não se afirma nada.
  const outsideBase = !file.clientId && Boolean(document) && !needsClient;
  const [deleting, setDeleting] = useState(false);
  // A posição do acerto é decidida uma vez: se ela seguisse o bloqueio ao
  // vivo, escolher o vendedor faria a seção pular para o fim no meio do uso.
  const [fixFirst] = useState(Boolean(blocker));
  const signs = fileReadingSigns(file, getBrtTodayIso());
  const priceTaxesNote = filePriceTaxesNote(file);
  const teach = useTeachPrompt({
    batchId,
    fileId: file.id,
    hasSigns: signs.length > 0,
    isBlocked: deleting || disabled,
  });
  const { confirm, isConfirming } = useConfirmReading(batchId, file.id);
  const isConfirmed = Boolean(header?.readingConfirmed);
  const canCheck = isRead && Boolean(header);
  // Os dois botões da conferência: a resposta da pessoa é o que ensina.
  const checkActions = (color: "amber" | "blue") => (
    <Alert.Actions>
      <Button.Root
        appearance="outline"
        color={color}
        size="sm"
        disabled={disabled || isConfirming}
        loading={isConfirming}
        onClick={() => confirm()}
      >
        <Button.Icon icon={CheckCircle2} />
        <Button.Title>Está certo</Button.Title>
      </Button.Root>
      <Button.Root
        appearance="solid"
        color={color}
        size="sm"
        disabled={disabled || isConfirming}
        onClick={() => teach.setOpen(true)}
      >
        <Button.Icon icon={MousePointerClick} />
        <Button.Title>Está errado</Button.Title>
      </Button.Root>
    </Alert.Actions>
  );

  const title = header
    ? header.orderNumber
      ? `Pedido ${header.orderNumber}`
      : "Pedido sem número"
    : file.fileName;

  const fixSection = isRead ? (
    <>
      {!fixFirst && <Divider.Root />}
      <Title variant="micro" color="muted">
        Antes de importar
      </Title>
      <PdfLearnedNotice
        file={file}
        override={override}
        onOverride={onOverride}
        disabled={disabled}
      />
      {needsClient && (
        <PdfClientFields
          factoryId={factoryId}
          readCode={header?.clientCode ?? null}
          override={override}
          onOverride={onOverride}
          disabled={disabled}
        />
      )}
      {/* Uma fileira só no desktop (3 ou 4 campos); no tablet, em pares,
                a Situação ocupa a linha inteira quando sobra sozinha. */}
      <Grid.Root
        cols={{ base: 1, tablet: 2, desktop: needsDate ? 4 : 3 }}
        gap={12}
      >
        {needsDate && (
          <Input.Date
            label="Data do pedido"
            required
            placeholder="dd/mm/aaaa"
            value={parseLocalDate(fileOrderDate(file, override))}
            disabled={disabled}
            onChange={(d) => onOverride({ orderDate: toIsoDate(d) || null })}
          />
        )}
        <Input.Select
          label="Vendedor"
          required
          placeholder="Escolha o vendedor"
          variant="single"
          options={sellers}
          value={sellers.find((o) => o.value === sellerId) ?? null}
          disabled={disabled}
          onChange={(val) => onOverride({ sellerId: pickedId(val) })}
        />
        <Input.Select
          label="Condição de pagamento"
          placeholder="Escolha ou digite, ex.: 30/60/90"
          variant="single"
          options={termOptions}
          value={paymentTerms ? toOption(paymentTerms) : null}
          disabled={disabled}
          hint={termsHint.error ? undefined : termsHint.message}
          error={termsHint.error ? termsHint.message : undefined}
          // Prazo que a fábrica não tem: entra como digitado, e a
          // importação o cadastra nela (o hint já avisa).
          onCreateOption={() => undefined}
          onChange={(val) => onOverride({ paymentTerms: pickedId(val) ?? "" })}
        />
        <Grid.Item span={{ tablet: needsDate ? 1 : 2, desktop: 1 }}>
          <Input.Select
            label="Situação"
            required
            placeholder="Escolha a situação"
            variant="single"
            options={statuses}
            value={statuses.find((o) => o.value === status) ?? null}
            disabled={disabled}
            onChange={(val) =>
              onOverride({
                status: (pickedId(val) as HistoryOrderStatus) ?? undefined,
              })
            }
          />
        </Grid.Item>
      </Grid.Root>
      {fixFirst && <Divider.Root />}
    </>
  ) : null;

  return (
    <Card.Root>
      <Card.Header>
        <Card.Header.Title>
          {title}
          <Badge.Root color={badge.color} size="sm">
            <Badge.Text>{badge.label}</Badge.Text>
          </Badge.Root>
          {outsideBase && (
            <Badge.Root color="warning" size="sm">
              <Badge.Text>Cliente fora da carteira</Badge.Text>
            </Badge.Root>
          )}
        </Card.Header.Title>
        {header && (
          <Card.Header.Description>{file.fileName}</Card.Header.Description>
        )}
        <Card.Header.Actions>
          {/* Ghost: excluir é saída, não o passo do card. O vermelho cheio
              gritava mais que o "Importar" e, no celular, virava uma faixa
              vermelha na largura toda. */}
          <Card.Header.Action
            icon={Trash2}
            label="Excluir PDF"
            appearance="ghost"
            color="red"
            size="sm"
            disabled={disabled}
            onClick={() => setDeleting(true)}
          />
        </Card.Header.Actions>
      </Card.Header>

      <Card.Body>
        {/* Todos os avisos juntos, no alto do card: o que trava, o convite a
            conferir a leitura e o que pede atenção vêm antes dos campos de
            acerto e dos dados lidos (pedido do usuário, 08/12/2026). */}
        {blocker && (
          <Notice variant="warning">
            Este PDF ainda não entra na importação: {blocker}
          </Notice>
        )}
        {/* Os sinais de leitura errada (inclusive a soma que não fecha)
            ficam num aviso só, com o caminho para ensinar ao lado. */}
        {signs.length > 0 && (
          <Alert.Root variant="warning">
            <Alert.Icon icon={Info} />
            <Alert.Content>
              <Alert.Title>A leitura pode ter errado</Alert.Title>
              <Alert.Description>
                {signs.length === 1 ? (
                  `${capitalize(signs[0])}.`
                ) : (
                  <ul className="list-disc pl-20">
                    {signs.map((sign) => (
                      <li key={sign}>{capitalize(sign)}.</li>
                    ))}
                  </ul>
                )}
              </Alert.Description>
              <Alert.Description>
                Confira no PDF: se os valores abaixo estão certos, diga que está
                certo e o aviso sai; se não, mostre onde fica o valor certo. Nos
                dois casos a leitura aprende para os próximos PDFs desta
                fábrica.
              </Alert.Description>
            </Alert.Content>
            {checkActions("amber")}
          </Alert.Root>
        )}
        {/* Sem sinal de erro, o convite a conferir fica no mesmo lugar e com
            o mesmo peso do aviso. Os dois abrem o card (só o acerto que trava
            vem antes): embaixo dos dados lidos, ninguém os achava (pedido do
            usuário, 08/12/2026). */}
        {canCheck && !isConfirmed && signs.length === 0 && (
          <Alert.Root variant="info">
            <Alert.Icon icon={Info} />
            <Alert.Content>
              <Alert.Title>Confira a leitura</Alert.Title>
              <Alert.Description>
                Os valores abaixo batem com o PDF? Dizer que está certo ensina a
                leitura; se algo estiver errado, mostre onde fica o valor certo.
                Nos dois casos os próximos PDFs desta fábrica saem melhores.
              </Alert.Description>
            </Alert.Content>
            {checkActions("blue")}
          </Alert.Root>
        )}
        {/* Conferida: o aviso vira um recado discreto, e o caminho para
            corrigir continua ali se a pessoa achar algo depois. */}
        {canCheck && isConfirmed && (
          <Alert.Root variant="success">
            <Alert.Icon icon={CheckCircle2} />
            <Alert.Content>
              <Alert.Description>
                Leitura conferida. Achou algo errado depois? Mostre onde fica.
              </Alert.Description>
            </Alert.Content>
            <Alert.Actions>
              <Button.Root
                appearance="ghost"
                color="green"
                size="sm"
                disabled={disabled}
                onClick={() => teach.setOpen(true)}
              >
                <Button.Icon icon={MousePointerClick} />
                <Button.Title>Mostrar onde fica</Button.Title>
              </Button.Root>
            </Alert.Actions>
          </Alert.Root>
        )}

        {/* Preço impresso com impostos somados: o pedido guarda sem, e a
            pessoa precisa saber por que o preço daqui não é o do PDF. */}
        {priceTaxesNote && <Notice variant="info">{priceTaxesNote}</Notice>}
        {header?.notesPaymentTerms && (
          <Notice variant="warning">
            As observações citam o prazo {header.notesPaymentTerms}, diferente
            da condição
            {header.paymentTerms ? ` ${header.paymentTerms}` : " do pedido"}. O
            pedido entra com a condição e a observação fica nas notas dele;
            confira com a fábrica.
          </Notice>
        )}
        {file.unreadableRows > 0 && (
          <Notice variant="warning">
            {plural(
              file.unreadableRows,
              "linha do PDF não deu",
              "linhas do PDF não deram"
            )}{" "}
            para ler; confira o pedido depois de importar.
          </Notice>
        )}
        {file.error && <Notice variant="error">{file.error}</Notice>}

        {/* Travado, o acerto vem logo abaixo dos avisos: o que falta não
            fica escondido embaixo dos dados lidos. */}
        {fixFirst && fixSection}

        {header && (
          <Card.Kpi.Group size="compact">
            <Card.Kpi>
              <Card.Kpi.Label>Total do pedido</Card.Kpi.Label>
              <Card.Kpi.Value status={amount ? "neutral" : "muted"} size="sm">
                {amount ? formatMoney(amount.total) : "Não informado"}
              </Card.Kpi.Value>
              {amount && amount.unpriced > 0 ? (
                <Card.Kpi.Delta>
                  {plural(amount.unpriced, "item sem preço", "itens sem preço")}
                </Card.Kpi.Delta>
              ) : (
                amount &&
                taxes && (
                  <Card.Kpi.Delta>
                    {formatMoney(amount.items)} em itens + {taxes}
                  </Card.Kpi.Delta>
                )
              )}
            </Card.Kpi>
            <Card.Kpi>
              <Card.Kpi.Label>Itens</Card.Kpi.Label>
              <Card.Kpi.Value size="sm">{itemCount}</Card.Kpi.Value>
            </Card.Kpi>
            <Card.Kpi>
              <Card.Kpi.Label>Data do pedido</Card.Kpi.Label>
              <Card.Kpi.Value
                size="sm"
                status={header.orderDate ? "neutral" : "muted"}
              >
                {header.orderDate
                  ? formatDate(header.orderDate)
                  : "Não informado"}
              </Card.Kpi.Value>
            </Card.Kpi>
            <Card.Kpi>
              <Card.Kpi.Label>Condição</Card.Kpi.Label>
              <Card.Kpi.Value
                size="sm"
                status={paymentTerms ? "neutral" : "muted"}
              >
                {paymentTerms ?? "Não informado"}
              </Card.Kpi.Value>
            </Card.Kpi>
          </Card.Kpi.Group>
        )}

        {header && (
          <Grid.Root cols={{ base: 1, desktop: 2 }} gap={16}>
            <Card.Field label="Cliente">
              <div className="flex min-w-0 flex-col gap-2">
                <Title
                  variant="body"
                  color={clientName ? undefined : "muted"}
                  className="break-words"
                >
                  {clientName ?? "Não identificado"}
                </Title>
                {byCode && (
                  <Title variant="body-xs" color="muted">
                    Achado pelo código na fábrica
                  </Title>
                )}
              </div>
            </Card.Field>
            <Card.Field
              label="CNPJ/CPF"
              value={document ? <DocumentNumber value={document} /> : null}
            />
            <Card.Field label="Nota fiscal" value={header.invoiceNumber} />
            <Card.Field label="Código na fábrica" value={header.clientCode} />
            {header.notes && (
              <Grid.Item span={{ base: 1, desktop: 2 }}>
                <Card.Field label="Observações">
                  <Title
                    variant="body"
                    className="break-words whitespace-pre-line"
                  >
                    {header.notes}
                  </Title>
                </Card.Field>
              </Grid.Item>
            )}
          </Grid.Root>
        )}

        {stalled && (
          <div className="flex flex-wrap items-center gap-8">
            <Title variant="body-xs" color="muted">
              O envio caiu no meio.
              {!canResend && " Escolha o arquivo de novo acima para reenviar."}
            </Title>
            {canResend && (
              <Button.Root
                appearance="outline"
                color="neutral"
                size="sm"
                disabled={disabled}
                onClick={onResend}
              >
                <Button.Icon icon={RotateCw} />
                <Button.Title>Enviar de novo</Button.Title>
              </Button.Root>
            )}
          </div>
        )}

        {!fixFirst && fixSection}
      </Card.Body>
      <DeletePdfFileModal
        batchId={batchId}
        file={file}
        open={deleting}
        onOpenChange={setDeleting}
      />
      {isRead && header && (
        <PdfTeachModal
          batchId={batchId}
          file={file}
          open={teach.isOpen}
          onOpenChange={teach.setOpen}
          onDismiss={teach.dismiss}
        />
      )}
    </Card.Root>
  );
}

/** Aviso do PDF numa caixa: o que pede conferência não se perde no meio dos dados. */
function Notice({
  variant,
  children,
}: {
  variant: "info" | "warning" | "error";
  children: React.ReactNode;
}) {
  return (
    <Alert.Root variant={variant}>
      <Alert.Icon icon={Info} />
      <Alert.Content>
        <Alert.Description>{children}</Alert.Description>
      </Alert.Content>
    </Alert.Root>
  );
}

/** "R$ 51,29 de IPI + R$ 10,00 de ST"; nulo sem imposto. */
function taxesText(ipi: number, st: number): string | null {
  const parts = [
    ipi > 0 ? `${formatMoney(ipi)} de IPI` : null,
    st > 0 ? `${formatMoney(st)} de ST` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" + ") : null;
}

const toOption = (name: string) => ({ value: name, label: name });

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);
