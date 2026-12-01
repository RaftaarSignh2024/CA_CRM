import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CredentialsService } from './credentials.service';

@UseGuards(AuthGuard('jwt'))
@Controller('credentials')
export class CredentialsController {
  constructor(private readonly service: CredentialsService) {}

  @Get()
  findAll(@Query('clientId') clientId?: string) {
    return this.service.list(clientId);
  }
}
