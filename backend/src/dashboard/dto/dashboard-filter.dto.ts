import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { EnvType } from '../../environments/entities/environment.entity';

/** Filters shared by every dashboard endpoint. */
export class DashboardFilterDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Only servers hosting applications of this project' })
  @IsOptional() @IsUUID()
  projectId?: string;

  @ApiPropertyOptional({ enum: EnvType, description: 'Only servers hosting applications of this environment type' })
  @IsOptional() @IsEnum(EnvType)
  environmentType?: EnvType;

  @ApiPropertyOptional({ example: 'AWS' })
  @IsOptional() @IsString()
  provider?: string;

  @ApiPropertyOptional({ example: 'eu-west-3' })
  @IsOptional() @IsString()
  region?: string;
}

export class PeriodQueryDto extends DashboardFilterDto {
  @ApiPropertyOptional({ default: 24, description: 'Period in hours (1 to 168)' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(168)
  hours: number = 24;
}

export class UsageQueryDto extends PeriodQueryDto {
  @ApiPropertyOptional({ description: 'Size of a chart point in minutes. Default: about 48 points over the period' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1440)
  bucketMinutes?: number;
}

export class AlertsChartQueryDto extends DashboardFilterDto {
  @ApiPropertyOptional({ default: 7, description: 'Number of days (1 to 90)' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(90)
  days: number = 7;
}