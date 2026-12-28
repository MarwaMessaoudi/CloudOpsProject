import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { Severity } from '../entities/alert-rule.entity';
import { AlertStatus } from '../entities/alert.entity';

export class QueryAlertsDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limit: number = 10;

  @ApiPropertyOptional({ enum: AlertStatus })
  @IsOptional() @IsEnum(AlertStatus)
  status?: AlertStatus;

  @ApiPropertyOptional({ enum: Severity })
  @IsOptional() @IsEnum(Severity)
  severity?: Severity;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  serverId?: string;

  @ApiPropertyOptional({ description: 'Triggered after (ISO date)' })
  @IsOptional() @Type(() => Date) @IsDate()
  from?: Date;

  @ApiPropertyOptional({ description: 'Triggered before (ISO date)' })
  @IsOptional() @Type(() => Date) @IsDate()
  to?: Date;
}