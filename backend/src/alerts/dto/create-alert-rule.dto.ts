import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { AlertMetric, Severity } from '../entities/alert-rule.entity';

export class CreateAlertRuleDto {
  @ApiProperty({ example: 'High CPU' })
  @IsString() @IsNotEmpty() @MaxLength(100)
  name: string;

  @ApiProperty({ enum: AlertMetric })
  @IsEnum(AlertMetric)
  metric: AlertMetric;

  @ApiPropertyOptional({ example: 85, description: 'Usage % that triggers the alert. Required for CPU and RAM, ignored for AVAILABILITY' })
  @IsOptional() @IsNumber() @Min(1) @Max(100)
  threshold?: number;

  @ApiPropertyOptional({ enum: Severity, default: Severity.WARNING })
  @IsOptional() @IsEnum(Severity)
  severity?: Severity;

  @ApiPropertyOptional({ format: 'uuid', nullable: true, description: 'Limit the rule to one server. Empty = all servers' })
  @IsOptional() @IsUUID()
  serverId?: string | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional() @IsBoolean()
  isActive?: boolean;
}