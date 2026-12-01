import {
  Controller,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  Body,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CreateClientDto } from './dto/create-client.dto';
import { CreateClientContactDto } from './dto/create-client-contact.dto';
import { CreateClientGroupDto } from './dto/create-client-group.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { UpdateClientGroupDto } from './dto/update-client-group.dto';
import { ClientsService } from './clients.service';

@UseGuards(AuthGuard('jwt'))
@Controller('clients')
export class ClientsController {
  constructor(private readonly clients: ClientsService) {}

  @Permissions('clients.read')
  @Get()
  list(
    @Query('q') q?: string,
    @Query('startsWith') startsWith?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.clients.list({ q, startsWith, status, page: p, pageSize: ps });
  }

  @Permissions('clients.read')
  @Get('groups')
  groups() {
    return this.clients.listGroups();
  }

  @Permissions('clients.read')
  @Get('groups/:id')
  getGroup(@Param('id') id: string) {
    return this.clients.getGroupById(id);
  }

  @Permissions('clients.read')
  @Get('groups/:id/clients')
  groupClients(
    @Param('id') id: string,
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.clients.listClientsByGroup(id, { q, page: p, pageSize: ps });
  }

  @Permissions('clients.write')
  @Post('groups')
  createGroup(@Body() dto: CreateClientGroupDto) {
    return this.clients.createGroup(dto);
  }

  @Permissions('clients.write')
  @Patch('groups/:id')
  updateGroup(@Param('id') id: string, @Body() dto: UpdateClientGroupDto) {
    return this.clients.updateGroup(id, dto);
  }

  @Permissions('clients.write')
  @Post('groups/:id/delete')
  deleteGroup(@Param('id') id: string) {
    return this.clients.deleteGroup(id);
  }

  @Permissions('clients.read')
  @Get('customer-code/last')
  lastCustomerCode() {
    return this.clients.lastCustomerCode();
  }

  @Permissions('clients.read')
  @Get('index')
  index(
    @Query('filter') filter?: string,
    @Query('q') q?: string,
    @Query('groupId') groupId?: string,
    @Query('departmentId') departmentId?: string,
    @Query('accountManagerId') accountManagerId?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.clients.index({
      filter,
      q,
      groupId,
      departmentId,
      accountManagerId,
      page: p,
      pageSize: ps,
    });
  }

  @Permissions('clients.read')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Get('import/template')
  importTemplate(@Query('type') type?: string) {
    return this.clients.importTemplate(type);
  }

  @Permissions('clients.read')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Get('import/export')
  exportExisting(@Query('part') part?: string) {
    return this.clients.exportCustomers(part);
  }

  @Permissions('clients.write')
  @Post('import/new')
  importNew(@Body() body: { items: any[] }) {
    return this.clients.importNew(body?.items ?? []);
  }

  @Permissions('clients.write')
  @Post('import/update')
  importUpdate(@Body() body: { items: any[] }) {
    return this.clients.importUpdate(body?.items ?? []);
  }

  @Permissions('clients.read')
  @Get(':id')
  get(@Param('id') id: string) {
    return this.clients.getById(id);
  }

  @Permissions('clients.write')
  @Post()
  create(@Body() dto: CreateClientDto) {
    return this.clients.create(dto);
  }

  @Permissions('clients.write')
  @Post(':id/contacts')
  addContact(@Param('id') id: string, @Body() dto: CreateClientContactDto) {
    return this.clients.addContact(id, dto);
  }

  @Permissions('clients.write')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateClientDto) {
    return this.clients.update(id, dto);
  }
}
