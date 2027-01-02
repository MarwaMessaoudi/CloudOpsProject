import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../users/enums/role.enum';
import { CreateMetricDto } from './dto/create-metric.dto';
import { QueryMetricsDto } from './dto/query-metrics.dto';
import { MonitoringService } from './monitoring.service';

@ApiTags('Monitoring')
@ApiBearerAuth()
@Controller('monitoring')
export class MonitoringController {
  constructor(private readonly monitoring: MonitoringService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Latest metric of every server (any role)' })
  overview() {
    return this.monitoring.overview();
  }

  @Get('servers/:id/latest')
  @ApiOperation({ summary: 'Latest CPU/RAM measure of a server (any role)' })
  latest(@Param('id', ParseUUIDPipe) id: string) {
    return this.monitoring.latest(id);
  }

  @Get('servers/:id/metrics')
  @ApiOperation({ summary: 'CPU/RAM history of a server, filtered by date range (any role)' })
  history(@Param('id', ParseUUIDPipe) id: string, @Query() query: QueryMetricsDto) {
    return this.monitoring.history(id, query);
  }

  @Get('servers/:id/availability')
  @ApiOperation({ summary: 'Availability rate and CPU/RAM stats over a period, default 24h (any role)' })
  availability(@Param('id', ParseUUIDPipe) id: string, @Query() query: QueryMetricsDto) {
    return this.monitoring.availability(id, query);
  }

  @Post('servers/:id/metrics')
  @Roles(Role.DEVOPS, Role.ADMIN)
  @ApiOperation({ summary: 'Push a measure manually, e.g. from a script on a test server (DEVOPS, ADMIN)' })
  push(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateMetricDto) {
    return this.monitoring.push(id, dto);
  }
}