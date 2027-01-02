import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Server } from '../servers/entities/server.entity';
import { AlertRulesService } from './alert-rules.service';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';
import { AlertRule } from './entities/alert-rule.entity';
import { Alert } from './entities/alert.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Alert, AlertRule, Server])],
  controllers: [AlertsController],
  providers: [AlertsService, AlertRulesService],
  exports: [AlertsService],
})
export class AlertsModule {}