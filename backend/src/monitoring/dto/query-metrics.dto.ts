import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsInt, IsOptional, Max, Min } from 'class-validator';

export class QueryMetricsDto {
  @ApiPropertyOptional({ description: 'Start (ISO date). Default: 1 hour ago', example: '2026-12-26T10:00:00Z' })
  @IsOptional() @Type(() => Date) @IsDate()
  from?: Date;

  @ApiPropertyOptional({ description: 'End (ISO date). Default: now' })
  @IsOptional() @Type(() => Date) @IsDate()
  to?: Date;

  @ApiPropertyOptional({ default: 200, description: 'Max points returned (the most recent ones)' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1000)
  limit: number = 200;
}