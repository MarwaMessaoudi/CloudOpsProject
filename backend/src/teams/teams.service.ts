import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { CreateTeamDto } from './dto/create-team.dto';
import { QueryTeamsDto } from './dto/query-teams.dto';
import { UpdateTeamDto } from './dto/update-team.dto';
import { Team } from './entities/team.entity';

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team) private readonly teams: Repository<Team>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async create(dto: CreateTeamDto) {
    await this.assertNameFree(dto.name);
    return this.teams.save(this.teams.create(dto));
  }

  async findAll({ page, limit, search }: QueryTeamsDto) {
    const qb = this.teams
      .createQueryBuilder('t')
      .loadRelationCountAndMap('t.memberCount', 't.members')
      .loadRelationCountAndMap('t.projectCount', 't.projects')
      .orderBy('t.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search) qb.andWhere('t.name ILIKE :s', { s: `%${search}%` });

    const [data, total] = await qb.getManyAndCount();
    return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) } };
  }

  // Members are returned with safe fields only
  async findOne(id: string) {
    const team = await this.teams.findOne({
      where: { id },
      relations: { members: true, projects: true },
      select: {
        members: { id: true, firstName: true, lastName: true, email: true, role: true },
      },
    });
    if (!team) throw new NotFoundException('Team not found');
    return team;
  }

  async update(id: string, dto: UpdateTeamDto) {
    const team = await this.findEntity(id);
    if (dto.name && dto.name !== team.name) await this.assertNameFree(dto.name);
    await this.teams.save(Object.assign(team, dto));
    return this.findOne(id);
  }

  // Projects of a deleted team stay, with teamId set to null
  async remove(id: string) {
    const team = await this.findEntity(id);
    await this.teams.remove(team);
    return { message: 'Team deleted' };
  }

  async addMember(teamId: string, userId: string) {
    const team = await this.findOne(teamId);
    if (!(await this.users.existsBy({ id: userId, isActive: true }))) {
      throw new NotFoundException('Active user not found');
    }
    if (team.members.some((m) => m.id === userId)) {
      throw new ConflictException('User is already a member of this team');
    }
    await this.teams.createQueryBuilder().relation(Team, 'members').of(teamId).add(userId);
    return this.findOne(teamId);
  }

  async removeMember(teamId: string, userId: string) {
    const team = await this.findOne(teamId);
    if (!team.members.some((m) => m.id === userId)) {
      throw new NotFoundException('User is not a member of this team');
    }
    await this.teams.createQueryBuilder().relation(Team, 'members').of(teamId).remove(userId);
    return this.findOne(teamId);
  }

  private async findEntity(id: string) {
    const team = await this.teams.findOneBy({ id });
    if (!team) throw new NotFoundException('Team not found');
    return team;
  }

  private async assertNameFree(name: string) {
    if (await this.teams.existsBy({ name })) {
      throw new ConflictException('A team with this name already exists');
    }
  }
}