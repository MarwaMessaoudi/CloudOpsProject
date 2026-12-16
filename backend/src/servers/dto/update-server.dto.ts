import { PartialType } from '@nestjs/swagger';
import { CreateServerDto } from './create-server.dto';

export class UpdateServerDto extends PartialType(CreateServerDto) {} //partialtype copiess all the properties of the CreateServerDto and makes them optional, so we can use it for updating a server 