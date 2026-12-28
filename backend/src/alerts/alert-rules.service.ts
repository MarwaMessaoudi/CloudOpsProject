import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Server } from '../servers/entities/server.entity';
import { CreateAlertRuleDto } from './dto/create-alert-rule.dto';
import { UpdateAlertRuleDto } from './dto/update-alert-rule.dto';
import { AlertMetric, AlertRule } from './entities/alert-rule.entity';

@Injectable()
export class AlertRulesService {
  constructor(
    @InjectRepository(AlertRule) private readonly rules: Repository<AlertRule>,
    @InjectRepository(Server) private readonly servers: Repository<Server>,
  ) {}

  async create(dto: CreateAlertRuleDto) {
    await this.validate(dto.metric, dto.threshold, dto.serverId);
    await this.assertNameFree(dto.name);
    const rule = await this.rules.save(
      this.rules.create(Object.assign({}, dto, { threshold: dto.metric === AlertMetric.AVAILABILITY ? null : (dto.threshold ?? null) })),
    );
    return this.findOne(rule.id);
  }

  findAll() {
    return this.rules.find({ relations: { server: true }, order: { createdAt: 'DESC' } });
  }

  async findOne(id: string) {
    const rule = await this.rules.findOne({ where: { id }, relations: { server: true } });
    if (!rule) throw new NotFoundException('Alert rule not found');
    return rule;
  }

  async update(id: string, dto: UpdateAlertRuleDto) {
    const rule = await this.findOne(id);
    const metric = dto.metric ?? rule.metric;
    const threshold = dto.threshold ?? rule.threshold ?? undefined;
    const serverId = dto.serverId === undefined ? rule.serverId : dto.serverId;

    await this.validate(metric, threshold, serverId);
    if (dto.name && dto.name !== rule.name) await this.assertNameFree(dto.name);

    await this.rules.update(id, Object.assign({}, dto, { threshold: metric === AlertMetric.AVAILABILITY ? null : threshold }));
    return this.findOne(id);
  }

  // Alerts already raised by this rule stay in the history
  async remove(id: string) {
    const rule = await this.findOne(id);
    await this.rules.remove(rule);
    return { message: 'Alert rule deleted' };
  }

  private async validate(metric: AlertMetric, threshold?: number, serverId?: string | null) {
    if (metric !== AlertMetric.AVAILABILITY && threshold === undefined) {
      throw new BadRequestException('threshold is required for CPU and RAM rules');
    }
    if (serverId && !(await this.servers.existsBy({ id: serverId }))) {
      throw new NotFoundException('Server not found');
    }
  }

  private async assertNameFree(name: string) {
    if (await this.rules.existsBy({ name })) {
      throw new ConflictException('An alert rule with this name already exists');
    }
  }
}