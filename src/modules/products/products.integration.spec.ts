import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { JwtAuthGuard } from '@shared/guards';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

describe('ProductsController (integration)', () => {
  let app: INestApplication;
  let canActivateSpy: jest.SpyInstance;

  beforeAll(async () => {
    canActivateSpy = jest
      .spyOn(JwtAuthGuard.prototype, 'canActivate')
      .mockImplementation(() => true as any);

    const moduleRef = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        {
          provide: ProductsService,
          useValue: {
            getProducts: jest.fn().mockResolvedValue({ data: [], meta: { total: 0 } }),
            getProductChanges: jest.fn().mockResolvedValue([]),
            getProductById: jest.fn().mockResolvedValue({ id: 'p1' }),
            getStream: jest.fn().mockReturnValue({ subscribe: jest.fn() }),
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    canActivateSpy.mockRestore();
    await app.close();
  });

  it('GET /products returns wrapped data', async () => {
    const response = await request(app.getHttpServer()).get('/products').expect(200);

    expect(response.body.status).toBe(true);
    expect(response.body.data.meta.total).toBe(0);
  });

  it('GET /products/changes returns wrapped changes', async () => {
    const response = await request(app.getHttpServer())
      .get('/products/changes')
      .expect(200);

    expect(response.body.status).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
  });
});
