import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../users/enums/role.enum';
import { AlertRulesService } from './alert-rules.service';
import { AlertsService } from './alerts.service';
import { CreateAlertRuleDto } from './dto/create-alert-rule.dto';
import { QueryAlertsDto } from './dto/query-alerts.dto';
import { UpdateAlertRuleDto } from './dto/update-alert-rule.dto';

@ApiTags('Alerts')
@ApiBearerAuth()
@Controller()
export class AlertsController {
  constructor(
    private readonly alerts: AlertsService,
    private readonly rules: AlertRulesService,
  ) {}

  // ----- incidents -----

  @Get('alerts')
  @ApiOperation({ summary: 'Alert / incident history with filters and pagination (any role)' })
  findAll(@Query() query: QueryAlertsDto) {
    return this.alerts.findAll(query);
  }

  @Get('alerts/:id')
  @ApiOperation({ summary: 'Get an alert (any role)' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.alerts.findOne(id);
  }

  @Patch('alerts/:id/acknowledge')
  @Roles(Role.DEVOPS, Role.ADMIN)
  @ApiOperation({ summary: 'Acknowledge an open alert (DEVOPS, ADMIN)' })
  acknowledge(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('id') userId: string) {
    return this.alerts.acknowledge(id, userId);
  }

  @Patch('alerts/:id/resolve')
  @Roles(Role.DEVOPS, Role.ADMIN)
  @ApiOperation({ summary: 'Mark an alert as resolved (DEVOPS, ADMIN)' })
  resolve(@Param('id', ParseUUIDPipe) id: string) {
    return this.alerts.resolve(id);
  }

  // ----- configurable thresholds -----

  @Get('alert-rules')
  @ApiOperation({ summary: 'List alert rules / thresholds (any role)' })
  findRules() {
    return this.rules.findAll();
  }

  @Get('alert-rules/:id')
  @ApiOperation({ summary: 'Get an alert rule (any role)' })
  findRule(@Param('id', ParseUUIDPipe) id: string) {
    return this.rules.findOne(id);
  }

  @Post('alert-rules')
  @Roles(Role.DEVOPS, Role.ADMIN)
  @ApiOperation({ summary: 'Create an alert rule (DEVOPS, ADMIN)' })
  createRule(@Body() dto: CreateAlertRuleDto) {
    return this.rules.create(dto);
  }

  @Patch('alert-rules/:id')
  @Roles(Role.DEVOPS, Role.ADMIN)
  @ApiOperation({ summary: 'Update an alert rule (DEVOPS, ADMIN)' })
  updateRule(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAlertRuleDto) {
    return this.rules.update(id, dto);
  }

  @Delete('alert-rules/:id')
  @Roles(Role.DEVOPS, Role.ADMIN)
  @ApiOperation({ summary: 'Delete an alert rule, its past alerts are kept (DEVOPS, ADMIN)' })
  removeRule(@Param('id', ParseUUIDPipe) id: string) {
    return this.rules.remove(id);
  }
}