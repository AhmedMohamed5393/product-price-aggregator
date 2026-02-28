import { Test } from '@nestjs/testing';
import { of } from 'rxjs';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

describe('ProductsController', () => {
  let controller: ProductsController;
  let service: jest.Mocked<ProductsService>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        {
          provide: ProductsService,
          useValue: {
            getProducts: jest.fn().mockResolvedValue({ data: [], meta: {} }),
            getProductChanges: jest.fn().mockResolvedValue([]),
            getProductById: jest.fn().mockResolvedValue({ id: 'x' }),
            getStream: jest.fn().mockReturnValue(of({ data: 'ok' })),
          },
        },
      ],
    }).compile();

    controller = moduleRef.get(ProductsController);
    service = moduleRef.get(ProductsService);
  });

  it('returns wrapped products list', async () => {
    const result = await controller.getProducts({} as any);

    expect(result.status).toBe(true);
    expect(service.getProducts).toHaveBeenCalled();
  });

  it('returns wrapped changes', async () => {
    const result = await controller.getChanges({ fromMinutes: 60 } as any);

    expect(result.status).toBe(true);
    expect(service.getProductChanges).toHaveBeenCalled();
  });

  it('returns wrapped product details', async () => {
    const result = await controller.getProductById(
      'b9f9a650-c677-4748-bf2f-c087e587de2d',
    );

    expect(result.status).toBe(true);
    expect(service.getProductById).toHaveBeenCalled();
  });
});
