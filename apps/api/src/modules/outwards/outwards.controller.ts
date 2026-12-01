import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CreateOutwardDto } from './dto/create-outward.dto';
import { OutwardsService } from './outwards.service';

@UseGuards(AuthGuard('jwt'))
@Controller('outwards')
export class OutwardsController {
  constructor(private readonly outwards: OutwardsService) {}

  @Post()
  create(@Body() dto: CreateOutwardDto) {
    return this.outwards.create(dto);
  }

  @Get()
  list(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.outwards.list(p, ps);
  }
}
