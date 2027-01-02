import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { AlertsChartQueryDto, DashboardFilterDto, PeriodQueryDto, UsageQueryDto } from './dto/dashboard-filter.dto';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Counters, average usage, availability and recent alerts, with filters (any role)' })
  summary(@Query() query: DashboardFilterDto) {
    return this.dashboard.summary(query);
  }

  @Get('charts/usage')
  @ApiOperation({ summary: 'Average CPU / RAM over time for a line chart (any role)' })
  usage(@Query() query: UsageQueryDto) {
    return this.dashboard.usageChart(query);
  }

  @Get('charts/alerts')
  @ApiOperation({ summary: 'Alerts per day and severity for a bar chart (any role)' })
  alerts(@Query() query: AlertsChartQueryDto) {
    return this.dashboard.alertsChart(query);
  }

  @Get('servers')
  @ApiOperation({ summary: 'Per-server averages, availability and alerts over a period (any role)' })
  servers(@Query() query: PeriodQueryDto) {
    return this.dashboard.serversStats(query);
  }
}