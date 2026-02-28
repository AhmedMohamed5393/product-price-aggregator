import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Res,
  Sse,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Observable } from 'rxjs';
import { SuccessClass } from '@shared/classes';
import { JwtAuthGuard } from '@shared/guards';
import { GetChangesQueryDto, GetProductsQueryDto } from './dto';
import { ProductsService } from './products.service';
import { REALTIME_PREVIEW } from './constants/realtime-preview.constant';

@ApiTags('products')
@ApiBearerAuth('jwt')
@UseGuards(JwtAuthGuard)
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get aggregated products with filtering and pagination',
  })
  public async getProducts(@Query() query: GetProductsQueryDto) {
    const data = await this.productsService.getProducts(query);
    return new SuccessClass(data);
  }

  @Get('changes')
  @ApiOperation({
    summary: 'Get products that changed in the requested timeframe',
  })
  public async getChanges(@Query() query: GetChangesQueryDto) {
    const data = await this.productsService.getProductChanges(query);
    return new SuccessClass(data);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get product details with price history' })
  public async getProductById(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.productsService.getProductById(id);
    return new SuccessClass(data);
  }

  @Get('stream/view')
  @ApiOperation({ summary: 'Simple HTML page to observe realtime changes' })
  public streamView(@Res() res: Response) {
    return res.type('text/html').send(REALTIME_PREVIEW);
  }

  @Sse('observe/stream')
  @ApiOperation({ summary: 'SSE stream of aggregation updates' })
  public stream(): Observable<any> {
    return this.productsService.getStream();
  }
}
