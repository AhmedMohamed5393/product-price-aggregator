import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrderEnum } from '@shared/enums';
import { GetChangesQueryDto, GetProductsQueryDto } from './dto';
import { ProductPriceHistoryRepository, ProductsRepository } from './repositories';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  let service: ProductsService;
  let productsRepository: jest.Mocked<ProductsRepository>;
  let historyRepository: jest.Mocked<ProductPriceHistoryRepository>;

  beforeEach(() => {
    productsRepository = {
      findAll: jest.fn(),
      findUniqueWithItsPriceHistory: jest.fn(),
      updateMany: jest.fn(),
      findExistingProductsByNormalizedProducts: jest.fn(),
      transaction: jest.fn(),
      createMany: jest.fn(),
      updateOne: jest.fn(),
    } as unknown as jest.Mocked<ProductsRepository>;

    historyRepository = {
      findPriceHistoryChangesByDate: jest.fn(),
      createMany: jest.fn(),
    } as unknown as jest.Mocked<ProductPriceHistoryRepository>;

    const configService = {
      get: jest.fn(),
      getOrThrow: jest.fn().mockReturnValue('http://localhost:3000'),
    } as unknown as ConfigService;

    service = new ProductsService(productsRepository, historyRepository, configService);
  });

  it('returns paginated products', async () => {
    productsRepository.findAll.mockResolvedValue([
      [
        {
          id: '1',
          provider: 'provider-a',
          externalId: 'ext1',
          name: 'Book',
          description: 'desc',
          price: { toString: () => '10.5' },
          currency: 'USD',
          availability: true,
          providerUpdated: new Date(),
          lastSyncedAt: new Date(),
          isStale: false,
        } as any,
      ],
      1,
    ]);

    const query: GetProductsQueryDto = {
      page: 1,
      limit: 20,
      order: OrderEnum.DESC,
    } as GetProductsQueryDto;

    const result = await service.getProducts(query);

    expect(result.meta.total).toBe(1);
    expect(result.data[0].price).toBe(10.5);
    expect(productsRepository.findAll).toHaveBeenCalledTimes(1);
  });

  it('throws when product is not found', async () => {
    productsRepository.findUniqueWithItsPriceHistory.mockResolvedValue(null);

    await expect(service.getProductById('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('groups latest changes by product', async () => {
    const now = new Date();
    historyRepository.findPriceHistoryChangesByDate.mockResolvedValue([
      {
        productId: 'p1',
        price: { toString: () => '20' },
        availability: true,
        changedAt: now,
        product: {
          id: 'p1',
          provider: 'provider-a',
          externalId: 'ext1',
          name: 'A',
          description: 'd',
          price: { toString: () => '20' },
          currency: 'USD',
          availability: true,
          providerUpdated: now,
          lastSyncedAt: now,
          isStale: false,
        },
      } as any,
      {
        productId: 'p1',
        price: { toString: () => '18' },
        availability: false,
        changedAt: new Date(now.getTime() - 1000),
        product: {
          id: 'p1',
          provider: 'provider-a',
          externalId: 'ext1',
          name: 'A',
          description: 'd',
          price: { toString: () => '18' },
          currency: 'USD',
          availability: false,
          providerUpdated: now,
          lastSyncedAt: now,
          isStale: false,
        },
      } as any,
    ]);

    const result = await service.getProductChanges({ fromMinutes: 60 } as GetChangesQueryDto);

    expect(result).toHaveLength(1);
    expect(result[0].latestChange.price).toBe(20);
  });
});
