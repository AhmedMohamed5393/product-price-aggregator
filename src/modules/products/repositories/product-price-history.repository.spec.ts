import { ProductPriceHistoryRepository } from './product-price-history.repository';

describe('ProductPriceHistoryRepository', () => {
  it('findPriceHistoryChangesByDate delegates to prisma', async () => {
    const rows = [{ productId: '1' }];
    const prisma = {
      productHistory: {
        findMany: jest.fn().mockResolvedValue(rows),
      },
    } as any;

    const repository = new ProductPriceHistoryRepository(prisma);

    const threshold = new Date();
    const result = await repository.findPriceHistoryChangesByDate(threshold);

    expect(prisma.productHistory.findMany).toHaveBeenCalledTimes(1);
    expect(result).toEqual(rows);
  });
});
