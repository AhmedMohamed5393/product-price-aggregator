import { Module } from '@nestjs/common';
import { PrismaModule } from 'prisma';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { ProductPriceHistoryRepository, ProductsRepository } from './repositories';

@Module({
  imports: [PrismaModule],
  controllers: [ProductsController],
  providers: [ProductsService, ProductsRepository, ProductPriceHistoryRepository],
  exports: [ProductsService],
})
export class ProductsModule {}
