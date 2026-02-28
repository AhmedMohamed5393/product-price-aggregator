import { Test } from '@nestjs/testing';
import { ProvidersController } from './providers.controller';
import { ProvidersService } from './providers.service';

describe('ProvidersController', () => {
  let controller: ProvidersController;
  let service: jest.Mocked<ProvidersService>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProvidersController],
      providers: [
        {
          provide: ProvidersService,
          useValue: {
            getProviderAProducts: jest.fn().mockReturnValue([]),
            getProviderBProducts: jest.fn().mockReturnValue([]),
            getProviderCProducts: jest.fn().mockReturnValue([]),
          },
        },
      ],
    }).compile();

    controller = moduleRef.get(ProvidersController);
    service = moduleRef.get(ProvidersService);
  });

  it('delegates provider A endpoint', () => {
    controller.getProviderAProducts();
    expect(service.getProviderAProducts).toHaveBeenCalledTimes(1);
  });

  it('delegates provider B endpoint', () => {
    controller.getProviderBProducts();
    expect(service.getProviderBProducts).toHaveBeenCalledTimes(1);
  });

  it('delegates provider C endpoint', () => {
    controller.getProviderCProducts();
    expect(service.getProviderCProducts).toHaveBeenCalledTimes(1);
  });
});
