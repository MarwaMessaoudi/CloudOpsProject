import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNumber, IsOptional, Max, Min } from 'class-validator';

export class CreateMetricDto {
  @ApiProperty({ example: 42.5, description: 'CPU usage in %' })
  @IsNumber() @Min(0) @Max(100)
  cpuUsage: number;

  @ApiProperty({ example: 63.1, description: 'RAM usage in %' })
  @IsNumber() @Min(0) @Max(100)
  ramUsage: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional() @IsBoolean()
  isAvailable?: boolean;
}