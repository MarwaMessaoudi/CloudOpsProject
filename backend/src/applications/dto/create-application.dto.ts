import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { AppStatus } from '../entities/application.entity';

export class CreateApplicationDto {
  @ApiProperty({ example: 'acme-api' })
  @IsString() @IsNotEmpty() @MaxLength(100)
  name: string;

  @ApiProperty({ example: '1.4.2' })
  @IsString() @IsNotEmpty() @MaxLength(50)
  version: string;

  @ApiPropertyOptional({ enum: AppStatus, default: AppStatus.STOPPED })
  @IsOptional() @IsEnum(AppStatus)
  status?: AppStatus;

  @ApiProperty({ format: 'uuid', description: 'Server hosting the application' })
  @IsUUID()
  serverId: string;

  @ApiProperty({ format: 'uuid', description: 'Environment (dev/staging/prod of a project)' })
  @IsUUID()
  environmentId: string;
}