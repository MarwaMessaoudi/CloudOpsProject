import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../users/enums/role.enum';
import { ApplicationsService } from './applications.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { QueryApplicationsDto } from './dto/query-applications.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';

@ApiTags('Applications')
@ApiBearerAuth()
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly apps: ApplicationsService) {}

  @Get()
  @ApiOperation({ summary: 'List applications with pagination, search and filters (any role)' })
  findAll(@Query() query: QueryApplicationsDto) {
    return this.apps.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an application with its server and environment (any role)' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.apps.findOne(id);
  }

  @Post()
  @Roles(Role.DEVOPS, Role.ADMIN)
  @ApiOperation({ summary: 'Create an application (DEVOPS, ADMIN)' })
  create(@Body() dto: CreateApplicationDto) {
    return this.apps.create(dto);
  }

  @Patch(':id')
  @Roles(Role.DEVOPS, Role.ADMIN)
  @ApiOperation({ summary: 'Update an application: version, status, server... (DEVOPS, ADMIN)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateApplicationDto) {
    return this.apps.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.DEVOPS, Role.ADMIN)
  @ApiOperation({ summary: 'Delete an application (DEVOPS, ADMIN)' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.apps.remove(id);
  }
}