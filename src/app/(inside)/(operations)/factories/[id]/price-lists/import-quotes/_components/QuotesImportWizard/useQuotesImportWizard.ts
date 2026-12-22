"use client";

import { useMemo, useState } from "react";

import {
  ActivePriceList,
  ImportPriceListResult,
} from "../../../_shared/interface";
import { useRunPriceListImport } from "../../../_shared/useRunPriceListImport";
import { CatalogProduct, SkippedItem, TargetMode } from "./interface";
import { useQuoteFiles } from "./useQuoteFiles";
import {
  buildQuotesInput,
  countMissingFromCatalog,
  countPriced,
  mergeQuotes,
  tierKey,
} from "./utils";

export interface QuotesImportWizardProps {
  companyFactoryId: string;
  factoryId: string;
  activeLists: ActivePriceList[];
  products: CatalogProduct[];
  /** Níveis que recebem preço próprio. */
  tierNames: string[];
  /** Níveis calculados a partir de outro: não aceitam preço importado. */
  derivedTierNames: string[];
}

export const TARGET_STEP = 2;
export const RESULT_STEP = 3;

interface ImportOutcome {
  result: ImportPriceListResult;
  skipped: SkippedItem[];
  unreadable: string[];
  defaultedPack: { sku: string; name: string }[];
}

export function useQuotesImportWizard({
  companyFactoryId,
  factoryId,
  activeLists,
  products,
  tierNames,
  derivedTierNames,
}: QuotesImportWizardProps) {
  const [step, setStep] = useState(0);
  const { files, addFiles, removeFile, setColumns, setTier } =
    useQuoteFiles(factoryId);
  const [choices, setChoices] = useState<Record<string, number>>({});
  const [pricesPerUnit, setPricesPerUnit] = useState<boolean | null>(null);

  const [mode, setMode] = useState<TargetMode>(
    activeLists.length > 0 ? "add" : "new"
  );
  const [targetId, setTargetId] = useState<string | null>(
    activeLists.length === 1 ? activeLists[0].id : null
  );
  const [listName, setListName] = useState("");
  const [region, setRegion] = useState("");
  const [validFrom, setValidFrom] = useState<Date | null>(() => new Date());
  const [validUntil, setValidUntil] = useState<Date | null>(null);

  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);
  const { runImport, isImporting } = useRunPriceListImport();

  // Nível digitado em um orçamento vira opção nos outros.
  const tierOptions = useMemo(() => {
    const names = new Map(tierNames.map((name) => [tierKey(name), name]));
    for (const { tierName } of files) {
      const key = tierKey(tierName);
      if (key && !names.has(key)) names.set(key, tierName.trim());
    }
    return [...names.values()];
  }, [files, tierNames]);

  const derivedKeys = useMemo(
    () => new Set(derivedTierNames.map(tierKey)),
    [derivedTierNames]
  );
  const isDerivedTier = (name: string) => derivedKeys.has(tierKey(name));

  const filesValid =
    files.length > 0 &&
    files.every(
      (file) =>
        file.status === "ready" &&
        countPriced(file.items) > 0 &&
        file.tierName.trim() !== "" &&
        !isDerivedTier(file.tierName)
    );

  const merged = useMemo(
    () => mergeQuotes(filesValid ? files : [], products, choices),
    [files, filesValid, products, choices]
  );
  const missingFromCatalog = useMemo(
    () => countMissingFromCatalog(merged.rows, products),
    [merged.rows, products]
  );
  const unreadable = files.flatMap((file) => file.unreadable);

  // Só quem já tem embalagem maior que 1 muda de preço com a resposta.
  const packExample = merged.rows.find((row) => row.unitPerPack > 1) ?? null;
  const target = activeLists.find((list) => list.id === targetId) ?? null;
  const replacedList =
    activeLists.find((list) => (list.region ?? "") === region.trim()) ?? null;

  const targetValid =
    mode === "add"
      ? target !== null
      : listName.trim() !== "" &&
        validFrom !== null &&
        (validUntil === null || validUntil >= validFrom);

  const stepValid = [
    filesValid,
    merged.rows.length > 0 && (packExample === null || pricesPerUnit !== null),
    targetValid,
  ];

  const goTo = (index: number) => {
    if (outcome || isImporting || index > TARGET_STEP) return;
    if (stepValid.slice(0, index).every(Boolean)) setStep(index);
  };

  const handleImport = () => {
    if (!stepValid.every(Boolean)) return;
    const input = buildQuotesInput({
      companyFactoryId,
      merged,
      pricesPerUnit: packExample !== null && pricesPerUnit === true,
      mode,
      target,
      listName,
      region,
      validFrom: validFrom ?? new Date(),
      validUntil,
    });
    // Guardado junto do resultado: a importação rebusca o cadastro, e a conta
    // refeita já não veria os produtos novos como novos.
    const { skipped } = merged;
    const defaultedPack = merged.rows
      .filter((row) => row.isNew)
      .map(({ sku, name }) => ({ sku, name }));
    return runImport(input, (result) => {
      setOutcome({ result, skipped, unreadable, defaultedPack });
      setStep(RESULT_STEP);
    });
  };

  return {
    step,
    goTo,
    stepValid,
    isImporting,
    outcome,
    isDirty: files.length > 0 && !outcome,
    handleImport,
    quotesStep: {
      files,
      tierOptions,
      isDerivedTier,
      onAdd: addFiles,
      onRemove: removeFile,
      onColumns: setColumns,
      onTier: setTier,
    },
    reviewStep: {
      merged,
      unreadable,
      missingFromCatalog,
      packExample,
      pricesPerUnit,
      onPricesPerUnit: setPricesPerUnit,
      onChoose: (key: string, price: number) =>
        setChoices((prev) => ({ ...prev, [key]: price })),
    },
    targetStep: {
      activeLists,
      mode,
      onMode: setMode,
      target,
      onTarget: setTargetId,
      listName,
      onListName: setListName,
      region,
      onRegion: setRegion,
      validFrom,
      onValidFrom: setValidFrom,
      validUntil,
      onValidUntil: setValidUntil,
      replacedList,
      disabled: isImporting,
    },
  };
}
