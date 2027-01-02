import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Team } from '../teams/entities/team.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { QueryProjectsDto } from './dto/query-projects.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project } from './entities/project.entity';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project) private readonly projects: Repository<Project>,
    @InjectRepository(Team) private readonly teams: Repository<Team>,
  ) {}

  async create(dto: CreateProjectDto) {
    await this.assertNameFree(dto.name);
    await this.assertTeamExists(dto.teamId);
    return this.projects.save(this.projects.create(dto));
  }

  async findAll({ page, limit, search, client, teamId, mine }: QueryProjectsDto, userId: string) {
    const qb = this.projects
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.team', 'team')
      .orderBy('p.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search) {
      qb.andWhere('(p.name ILIKE :s OR p.client ILIKE :s)', { s: `%${search}%` });
    }
    if (client) qb.andWhere('p.client ILIKE :client', { client });
    if (teamId) qb.andWhere('p.teamId = :teamId', { teamId });
    if (mine === 'true') {
      qb.andWhere(
        'EXISTS (SELECT 1 FROM team_members tm WHERE tm."teamId" = p."teamId" AND tm."userId" = :userId)',
        { userId },
      );
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) } };
  }

  async findOne(id: string, withDetails = false) {
    const project = await this.projects.findOne({
      where: { id },
      relations: withDetails ? { environments: true, team: true } : {},
    });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  async update(id: string, dto: UpdateProjectDto) {
    const project = await this.findOne(id);
    if (dto.name && dto.name !== project.name) await this.assertNameFree(dto.name);
    await this.assertTeamExists(dto.teamId);
    return this.projects.save(Object.assign(project, dto));
  }

  async remove(id: string) {
    const project = await this.findOne(id);
    await this.projects.remove(project);
    return { message: 'Project deleted' };
  }

  private async assertTeamExists(teamId?: string | null) {
    if (teamId && !(await this.teams.existsBy({ id: teamId }))) {
      throw new NotFoundException('Team not found');
    }
  }

  private async assertNameFree(name: string) {
    if (await this.projects.exists({ where: { name } })) {
      throw new ConflictException('A project with this name already exists');
    }
  }
}