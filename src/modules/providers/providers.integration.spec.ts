import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { ProvidersController } from './providers.controller';
import { ProvidersService } from './providers.service';

describe('ProvidersController (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProvidersController],
      providers: [
        {
          provide: ProvidersService,
          useValue: {
            getProviderAProducts: jest.fn().mockReturnValue([{ id: 'a1' }]),
            getProviderBProducts: jest.fn().mockReturnValue([{ productId: 'b1' }]),
            getProviderCProducts: jest.fn().mockReturnValue([{ sku: 'c1' }]),
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /external/provider-a/products', async () => {
    const response = await request(app.getHttpServer())
      .get('/external/provider-a/products')
      .expect(200);

    expect(response.body[0].id).toBe('a1');
  });
});
