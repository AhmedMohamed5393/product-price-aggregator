import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProvidersService } from './providers.service';

@ApiTags('external-providers')
@Controller('external')
export class ProvidersController {
  constructor(private readonly providersService: ProvidersService) {}

  @Get('provider-a/products')
  @ApiOperation({ summary: 'Simulated provider A products' })
  public getProviderAProducts() {
    return this.providersService.getProviderAProducts();
  }

  @Get('provider-b/products')
  @ApiOperation({ summary: 'Simulated provider B products' })
  public getProviderBProducts() {
    return this.providersService.getProviderBProducts();
  }

  @Get('provider-c/products')
  @ApiOperation({ summary: 'Simulated provider C products' })
  public getProviderCProducts() {
    return this.providersService.getProviderCProducts();
  }
}
