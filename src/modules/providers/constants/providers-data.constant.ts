import { Currency } from "../enums";
import { ProviderAProduct, ProviderBProduct, ProviderCProduct } from "../interfaces/provider-products.interface";

export const providerAProducts: ProviderAProduct[] = [
    {
        id: 'ebook-101',
        name: 'NestJS In Action',
        description: 'Digital e-book about NestJS architecture.',
        price: 25,
        currency: Currency.USD,
        availability: true,
        lastUpdated: new Date().toISOString(),
    },
    {
        id: 'course-202',
        name: 'TypeScript Masterclass',
        description: 'Self-paced video course for advanced TypeScript.',
        price: 59,
        currency: Currency.USD,
        availability: true,
        lastUpdated: new Date().toISOString(),
    },
];
export const providerBProducts: ProviderBProduct[] = [
    {
        productId: 'ebook-101',
        title: 'NestJS In Action',
        details: 'A practical digital guide for NestJS.',
        pricing: { amount: 24, currencyCode: Currency.USD },
        inStock: true,
        updatedAt: new Date().toISOString(),
    },
    {
        productId: 'license-303',
        title: 'JetBrains Toolkit License',
        details: 'Monthly software license bundle.',
        pricing: { amount: 18, currencyCode: Currency.USD },
        inStock: true,
        updatedAt: new Date().toISOString(),
    },
];
export const providerCProducts: ProviderCProduct[] = [
    {
        sku: 'course-202',
        displayName: 'TypeScript Masterclass',
        summary: 'Recorded course with quizzes.',
        offerPrice: '57.50',
        money: 'USD',
        state: 'available',
        touchedAt: Date.now(),
    },
    {
        sku: 'plugin-404',
        displayName: 'Productivity Plugin Pro',
        summary: 'Premium plugin for IDE productivity.',
        offerPrice: '12.90',
        money: 'USD',
        state: 'available',
        touchedAt: Date.now(),
    },
];
