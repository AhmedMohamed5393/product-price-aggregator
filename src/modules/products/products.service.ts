import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, Product } from '@prisma/client';
import axios from 'axios';
import { Subject } from 'rxjs';
import { PrismaService } from 'prisma';
import { GetChangesQueryDto, GetProductsQueryDto } from './dto';
import { NormalizedProduct } from './interfaces';
import { ProductPriceHistoryRepository, ProductsRepository } from './repositories';
import { OrderEnum } from '@shared/enums';

interface ProviderEndpoint {
  provider: string;
  url: string;
  normalize: (payload: unknown) => NormalizedProduct[];
}

@Injectable()
export class ProductsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ProductsService.name);
  private readonly stream = new Subject<any>();
  private syncTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly productsRepository: ProductsRepository,
    private readonly productPriceHistoryRepository: ProductPriceHistoryRepository,
    private readonly configService: ConfigService,
  ) {}

  public onModuleInit() {
    this.aggregateOnce();

    const intervalMs = this.configService.get<number>('FETCH_INTERVAL_MS') ?? 8000;
    this.syncTimer = setInterval(() => this.aggregateOnce(), intervalMs);
  }

  public onModuleDestroy() {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
    }
  }

  public getStream() {
    return this.stream.asObservable();
  }

  public async getProducts(query: GetProductsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const order = query.order;

    const where: Prisma.ProductWhereInput = {
      ...(query.name
        ? { name: { contains: query.name, mode: 'insensitive' } }
        : {}),
      ...(query.provider ? { provider: query.provider } : {}),
      ...(typeof query.availability === 'boolean'
        ? { availability: query.availability }
        : {}),
      ...(query.minPrice || query.maxPrice
        ? {
            price: {
              ...(query.minPrice ? { gte: query.minPrice } : {}),
              ...(query.maxPrice ? { lte: query.maxPrice } : {}),
            },
          }
        : {}),
    };
    const [rows, total] = await this.productsRepository.findAll(where, order, page, limit);

    return {
      data: rows.map((row) => this.toProductResponse(row)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  public async getProductById(id: string) {
    const product = await this.productsRepository.findUniqueWithItsPriceHistory(id);
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return {
      ...this.toProductResponse(product),
      priceHistory: product.priceHistory.map((item) => ({
        id: item.id,
        price: Number(item.price.toString()),
        availability: item.availability,
        changedAt: item.changedAt,
        providerUpdatedAt: item.providerUpdatedAt,
      })),
    };
  }

  public async getProductChanges(query: GetChangesQueryDto) {
    const fromMinutes = query.fromMinutes ?? 60;
    const threshold = new Date(Date.now() - fromMinutes * 60 * 1000);

    const changes = await this.productPriceHistoryRepository.findPriceHistoryChangesByDate(threshold);

    const grouped = new Map<string, (typeof changes)[number]>();
    changes.forEach((entry) => {
      if (!grouped.has(entry.productId)) {
        grouped.set(entry.productId, entry);
      }
    });

    return Array.from(grouped.values()).map((entry) => ({
      product: this.toProductResponse(entry.product),
      latestChange: {
        price: Number(entry.price.toString()),
        availability: entry.availability,
        changedAt: entry.changedAt,
      },
    }));
  }

  private async aggregateOnce() {
    const endpoints = this.getProviderEndpoints();

    const fetchTasks = endpoints.map((endpoint) => this.fetchProvider(endpoint));
    const results = await Promise.allSettled(fetchTasks);

    let totalUpsertRows = 0;

    for (const result of results) {
      if (result.status === 'fulfilled') {
        totalUpsertRows += result.value;
      }
    }

    await this.markStaleProducts();

    this.stream.next({
      data: {
        at: new Date().toISOString(),
        totalUpsertRows,
      },
    });
  }

  private async fetchProvider(endpoint: ProviderEndpoint): Promise<number> {
    try {
      const payload = await this.fetchWithRetry(endpoint.url, 3, 350);
      const normalized = endpoint.normalize(payload);
      return this.persistNormalizedProducts(normalized);
    } catch (error) {
      this.logger.error(
        `Failed to sync provider ${endpoint.provider}: ${String(error)}`,
      );
      return 0;
    }
  }

  private async fetchWithRetry(url: string, maxAttempts: number, delayMs: number) {
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await axios.get(url, { timeout: 2000 });
        return response.data;
      } catch (error) {
        lastError = error;
        if (attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
      }
    }

    throw lastError;
  }

  private async persistNormalizedProducts(
    products: NormalizedProduct[],
  ): Promise<number> {
    if (!products.length) return 0;

    const now = new Date();

    const existingProducts =
      await this.productsRepository.findExistingProductsByNormalizedProducts(
        products,
      );

    const existingMap = new Map(
      existingProducts.map((p: { provider: string; externalId: string; }) => [
        `${p.provider}-${p.externalId}`,
        p,
      ]),
    );

    const toCreate = [];
    const toUpdate = [];
    const historyToCreate = [];

    for (const product of products) {
      const key = `${product.provider}-${product.externalId}`;
      const existing: any = existingMap.get(key);

      const baseData = {
        provider: product.provider,
        externalId: product.externalId,
        name: product.name,
        description: product.description,
        price: product.price,
        currency: product.currency,
        availability: product.availability,
        providerUpdated: product.providerUpdated,
        lastSyncedAt: now,
        isStale: false,
      };

      if (!existing) {
        toCreate.push(baseData);

        historyToCreate.push({
          price: product.price,
          availability: product.availability,
          providerUpdatedAt: product.providerUpdated,
        });

        continue;
      }

      const priceChanged =
        Number(existing.price.toString()) !== product.price;

      const availabilityChanged =
        existing.availability !== product.availability;

      if (priceChanged || availabilityChanged) {
        historyToCreate.push({
          productId: existing.id,
          price: product.price,
          availability: product.availability,
          providerUpdatedAt: product.providerUpdated,
        });
      }

      toUpdate.push({
        where: {
          provider_externalId: {
            provider: product.provider,
            externalId: product.externalId,
          },
        },
        data: baseData,
      });
    }

    await this.productsRepository.transaction(async (tx: PrismaService) => {
      const productRepo = new ProductsRepository(tx);
      const historyRepo = new ProductPriceHistoryRepository(tx);

      if (toCreate.length) {
        await productRepo.createMany(toCreate, true);
      }

      if (toUpdate.length) {
        await Promise.all(
          toUpdate.map((u) => productRepo.updateOne(u)),
        );
      }

      if (historyToCreate.length) {
        await historyRepo.createMany(historyToCreate, true);
      }
    });

    return products.length;
  }

  private async markStaleProducts() {
    const staleAfterSeconds =
      this.configService.get<number>('STALE_AFTER_SECONDS') ?? 20;
    const staleThreshold = new Date(Date.now() - staleAfterSeconds * 1000);

    await this.productsRepository.updateMany({
      where: {
        lastSyncedAt: { lt: staleThreshold },
      },
      data: {
        isStale: true,
      },
    });
  }

  private getProviderEndpoints(): ProviderEndpoint[] {
    const baseUrl = this.configService.getOrThrow<string>('AGGREGATOR_BASE_URL')
      ?? `http://localhost:${this.configService.get<number>('PORT') ?? 3000}`;

    return [
      {
        provider: 'provider-a',
        url:
          this.configService.get<string>('PROVIDER_A_URL')
          ?? `${baseUrl}/external/provider-a/products`,
        normalize: this.normalizeProviderA,
      },
      {
        provider: 'provider-b',
        url:
          this.configService.get<string>('PROVIDER_B_URL')
          ?? `${baseUrl}/external/provider-b/products`,
        normalize: this.normalizeProviderB,
      },
      {
        provider: 'provider-c',
        url:
          this.configService.get<string>('PROVIDER_C_URL')
          ?? `${baseUrl}/external/provider-c/products`,
        normalize: this.normalizeProviderC,
      },
    ];
  }

  private normalizeProviderA = (payload: unknown): NormalizedProduct[] => {
    if (!Array.isArray(payload)) {
      return [];
    }

    return payload.map((row) => {
      const item = row as Record<string, unknown>;
      return {
        provider: 'provider-a',
        externalId: String(item.id),
        name: String(item.name),
        description: String(item.description),
        price: Number(item.price),
        currency: String(item.currency),
        availability: Boolean(item.availability),
        providerUpdated: new Date(String(item.lastUpdated)),
      };
    });
  };

  private normalizeProviderB = (payload: unknown): NormalizedProduct[] => {
    if (!Array.isArray(payload)) {
      return [];
    }

    return payload.map((row) => {
      const item = row as Record<string, unknown>;
      const pricing = (item.pricing ?? {}) as Record<string, unknown>;
      return {
        provider: 'provider-b',
        externalId: String(item.productId),
        name: String(item.title),
        description: String(item.details),
        price: Number(pricing.amount),
        currency: String(pricing.currencyCode),
        availability: Boolean(item.inStock),
        providerUpdated: new Date(String(item.updatedAt)),
      };
    });
  };

  private normalizeProviderC = (payload: unknown): NormalizedProduct[] => {
    if (!Array.isArray(payload)) {
      return [];
    }

    return payload.map((row) => {
      const item = row as Record<string, unknown>;
      return {
        provider: 'provider-c',
        externalId: String(item.sku),
        name: String(item.displayName),
        description: String(item.summary),
        price: Number(item.offerPrice),
        currency: String(item.money),
        availability: String(item.state) === 'available',
        providerUpdated: new Date(Number(item.touchedAt)),
      };
    });
  };

  private toProductResponse(product: Product) {
    return {
      id: product.id,
      provider: product.provider,
      externalId: product.externalId,
      name: product.name,
      description: product.description,
      price: Number(product.price.toString()),
      currency: product.currency,
      availability: product.availability,
      providerUpdated: product.providerUpdated,
      lastSyncedAt: product.lastSyncedAt,
      isStale: product.isStale,
    };
  }
}
