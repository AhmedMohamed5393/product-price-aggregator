import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DEFAULT_AVAILABILITY_TOGGLE_CHANCE,
  DEFAULT_PRICE_JITTER_RANGE,
  DEFAULT_SIMULATION_INTERVAL_MS,
  MIN_PRICE,
} from './constants/provider-simulation.constant';
import {
  ProviderAProduct,
  ProviderBProduct,
  ProviderCProduct,
} from './interfaces/provider-products.interface';
import { providerAProducts, providerBProducts, providerCProducts } from './constants';

@Injectable()
export class ProvidersService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ProvidersService.name);
  private readonly simulationIntervalMs: number;
  private readonly priceJitterRange: number;
  private readonly availabilityToggleChance: number;
  private readonly providerAProducts: ProviderAProduct[];
  private readonly providerBProducts: ProviderBProduct[];
  private readonly providerCProducts: ProviderCProduct[];

  private mutationTimer: NodeJS.Timeout | null = null;

  constructor(private readonly configService: ConfigService) {
    this.simulationIntervalMs =
      this.configService.get<number>('PROVIDER_SIMULATION_INTERVAL_MS')
      ?? DEFAULT_SIMULATION_INTERVAL_MS;
    this.priceJitterRange =
      this.configService.get<number>('PROVIDER_PRICE_JITTER_RANGE')
      ?? DEFAULT_PRICE_JITTER_RANGE;
    this.availabilityToggleChance =
      this.configService.get<number>('PROVIDER_AVAILABILITY_TOGGLE_CHANCE')
      ?? DEFAULT_AVAILABILITY_TOGGLE_CHANCE;

    this.providerAProducts = providerAProducts;
    this.providerBProducts = providerBProducts;
    this.providerCProducts = providerCProducts;
  }

  onModuleInit() {
    this.mutationTimer = setInterval(
      () => this.mutateData(),
      this.simulationIntervalMs,
    );
    this.logger.log(
      `Provider simulator started (interval=${this.simulationIntervalMs}ms, jitter=±${this.priceJitterRange}, toggleChance=${this.availabilityToggleChance})`,
    );
  }

  onModuleDestroy() {
    if (this.mutationTimer) {
      clearInterval(this.mutationTimer);
    }
  }

  public getProviderAProducts() {
    return this.providerAProducts.map((product) => ({ ...product }));
  }

  public getProviderBProducts() {
    return this.providerBProducts.map((product) => ({
      ...product,
      pricing: { ...product.pricing },
    }));
  }

  public getProviderCProducts() {
    return this.providerCProducts.map((product) => ({ ...product }));
  }

  private mutateData() {
    this.providerAProducts.forEach((product) => {
      product.price = this.jitterPrice(product.price);
      product.availability = this.maybeToggleAvailability(product.availability);
      product.lastUpdated = new Date().toISOString();
    });

    this.providerBProducts.forEach((product) => {
      product.pricing.amount = this.jitterPrice(product.pricing.amount);
      product.inStock = this.maybeToggleAvailability(product.inStock);
      product.updatedAt = new Date().toISOString();
    });

    this.providerCProducts.forEach((product) => {
      product.offerPrice = this.jitterPrice(Number(product.offerPrice)).toFixed(2);
      product.state = this.maybeToggleAvailability(product.state === 'available')
        ? 'available'
        : 'unavailable';
      product.touchedAt = Date.now();
    });
  }

  private jitterPrice(price: number): number {
    const change =
      Math.random() * (this.priceJitterRange * 2) - this.priceJitterRange;
    const nextPrice = Math.max(MIN_PRICE, price + change);
    return Number(nextPrice.toFixed(2));
  }

  private maybeToggleAvailability(current: boolean): boolean {
    if (Math.random() < this.availabilityToggleChance) {
      return !current;
    }

    return current;
  }
}
