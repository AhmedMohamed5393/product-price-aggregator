export interface ProviderAProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  availability: boolean;
  lastUpdated: string;
}

export interface ProviderBProduct {
  productId: string;
  title: string;
  details: string;
  pricing: {
    amount: number;
    currencyCode: string;
  };
  inStock: boolean;
  updatedAt: string;
}

export interface ProviderCProduct {
  sku: string;
  displayName: string;
  summary: string;
  offerPrice: string;
  money: string;
  state: 'available' | 'unavailable';
  touchedAt: number;
}
