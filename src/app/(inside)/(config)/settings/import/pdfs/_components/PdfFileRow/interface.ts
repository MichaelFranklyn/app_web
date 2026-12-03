export interface PdfCompanyFactoryData {
  companyFactories: { edges: { node: { id: string } }[] };
}

export interface PdfFactoryPaymentTermsData {
  factoryPaymentTerms: {
    totalCount: number;
    edges: { node: PdfPaymentTermNode }[];
  };
}

export interface PdfPaymentTermNode {
  id: string;
  name: string;
}
