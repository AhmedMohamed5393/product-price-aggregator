import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, Max, Min } from 'class-validator';

export class GetChangesQueryDto {
  @ApiPropertyOptional({
    description: 'Look back window in minutes',
    example: 60,
    default: 60,
  })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(24 * 60)
  fromMinutes?: number = 60;
}
