import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Environment } from '../environments/entities/environment.entity';
import { Server } from '../servers/entities/server.entity';
import { CreateApplicationDto } from './dto/create-application.dto';
import { QueryApplicationsDto } from './dto/query-applications.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';
import { Application } from './entities/application.entity';

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(Application) private readonly apps: Repository<Application>,
    @InjectRepository(Server) private readonly servers: Repository<Server>,
    @InjectRepository(Environment) private readonly envs: Repository<Environment>,
  ) {}

  async create(dto: CreateApplicationDto) {
    await this.assertRefs(dto.serverId, dto.environmentId);
    await this.assertUnique(dto.name, dto.serverId, dto.environmentId);
    const app = await this.apps.save(this.apps.create(dto));
    return this.findOne(app.id);
  }

  async findAll({ page, limit, search, status, serverId, environmentId, projectId }: QueryApplicationsDto) {
    const qb = this.apps
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.server', 'server')
      .leftJoinAndSelect('a.environment', 'env')
      .orderBy('a.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search) qb.andWhere('a.name ILIKE :s', { s: `%${search}%` });
    if (status) qb.andWhere('a.status = :status', { status });
    if (serverId) qb.andWhere('a.serverId = :serverId', { serverId });
    if (environmentId) qb.andWhere('a.environmentId = :environmentId', { environmentId });
    if (projectId) qb.andWhere('env.projectId = :projectId', { projectId });

    const [data, total] = await qb.getManyAndCount();
    return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) } };
  }

  async findOne(id: string) {
    const app = await this.apps.findOne({
      where: { id },
      relations: { server: true, environment: { project: true } },
    });
    if (!app) throw new NotFoundException('Application not found');
    return app;
  }

  async update(id: string, dto: UpdateApplicationDto) {
    const app = await this.findOne(id);
    const serverId = dto.serverId ?? app.serverId;
    const environmentId = dto.environmentId ?? app.environmentId;
    const name = dto.name ?? app.name;

    if (dto.serverId || dto.environmentId) await this.assertRefs(dto.serverId, dto.environmentId);
    if (name !== app.name || serverId !== app.serverId || environmentId !== app.environmentId) {
      await this.assertUnique(name, serverId, environmentId);
    }
    await this.apps.update(id, dto);
    return this.findOne(id);
  }

  async remove(id: string) {
    const app = await this.findOne(id);
    await this.apps.remove(app);
    return { message: 'Application deleted' };
  }

  private async assertRefs(serverId?: string, environmentId?: string) {
    if (serverId && !(await this.servers.existsBy({ id: serverId }))) {
      throw new NotFoundException('Server not found');
    }
    if (environmentId && !(await this.envs.existsBy({ id: environmentId }))) {
      throw new NotFoundException('Environment not found');
    }
  }

  private async assertUnique(name: string, serverId: string, environmentId: string) {
    if (await this.apps.existsBy({ name, serverId, environmentId })) {
      throw new ConflictException('This application already exists on this server and environment');
    }
  }
}