import { OrderEnum } from '@shared/enums';
import { ProductsRepository } from './products.repository';

describe('ProductsRepository', () => {
  it('findAll uses prisma transaction', async () => {
    const transactionResult: [any[], number] = [[], 0];
    const prisma = {
      product: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      $transaction: jest.fn().mockResolvedValue(transactionResult),
    } as any;

    const repository = new ProductsRepository(prisma);

    const result = await repository.findAll({}, OrderEnum.DESC, 1, 20);

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(result).toEqual(transactionResult);
  });

  it('updateMany delegates to prisma', async () => {
    const prisma = {
      product: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    } as any;

    const repository = new ProductsRepository(prisma);

    const args = { where: { isStale: false }, data: { isStale: true } } as any;
    const result = await repository.updateMany(args);

    expect(prisma.product.updateMany).toHaveBeenCalledWith(args);
    expect(result.count).toBe(1);
  });
});
