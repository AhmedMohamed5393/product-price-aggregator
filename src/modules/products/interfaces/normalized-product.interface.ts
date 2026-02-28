export interface NormalizedProduct {
  provider: string;
  externalId: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  availability: boolean;
  providerUpdated: Date;
}
