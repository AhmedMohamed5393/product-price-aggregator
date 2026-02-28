import { ApiPropertyOptional } from '@nestjs/swagger';
import { PageOptionsDto } from '@shared/pagination/pageOption.dto';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';

export class GetProductsQueryDto extends PageOptionsDto {
  @ApiPropertyOptional({ example: 'nest' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 10 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @IsPositive()
  minPrice?: number;

  @ApiPropertyOptional({ example: 100 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @IsPositive()
  maxPrice?: number;

  @ApiPropertyOptional({ example: true })
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsOptional()
  @IsBoolean()
  availability?: boolean;

  @ApiPropertyOptional({ example: 'provider-a' })
  @IsOptional()
  @IsString()
  provider?: string;
}
