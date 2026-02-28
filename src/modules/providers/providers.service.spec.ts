import { ConfigService } from '@nestjs/config';
import { ProvidersService } from './providers.service';

describe('ProvidersService', () => {
  let service: ProvidersService;

  beforeEach(() => {
    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'PROVIDER_SIMULATION_INTERVAL_MS') return 1000;
        if (key === 'PROVIDER_PRICE_JITTER_RANGE') return 1;
        if (key === 'PROVIDER_AVAILABILITY_TOGGLE_CHANCE') return 0.1;
        return undefined;
      }),
    } as unknown as ConfigService;

    service = new ProvidersService(configService);
  });

  it('returns provider A products clone', () => {
    const first = service.getProviderAProducts();
    first[0].name = 'changed';

    const second = service.getProviderAProducts();
    expect(second[0].name).not.toBe('changed');
  });

  it('starts and stops simulation timer', () => {
    jest.useFakeTimers();
    const setIntervalSpy = jest.spyOn(global, 'setInterval');
    const clearIntervalSpy = jest.spyOn(global, 'clearInterval');

    service.onModuleInit();
    service.onModuleDestroy();

    expect(setIntervalSpy).toHaveBeenCalled();
    expect(clearIntervalSpy).toHaveBeenCalled();

    jest.useRealTimers();
  });
});
