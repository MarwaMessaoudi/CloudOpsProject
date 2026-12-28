import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBooleanString, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class QueryProjectsDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limit: number = 10;

  @ApiPropertyOptional({ description: 'Search in name or client' })
  @IsOptional() @IsString()
  search?: string;

    @ApiPropertyOptional({ description: 'Exact client name (case-insensitive)' })
  @IsOptional() @IsString()
  client?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  teamId?: string;

  @ApiPropertyOptional({ enum: ['true', 'false'], description: 'Only projects of my teams' })
  @IsOptional() @IsBooleanString()
  mine?: string;
}