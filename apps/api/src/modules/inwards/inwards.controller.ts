import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CreateInwardDto } from './dto/create-inward.dto';
import { InwardsService } from './inwards.service';

@UseGuards(AuthGuard('jwt'))
@Controller('inwards')
export class InwardsController {
  constructor(private readonly inwards: InwardsService) {}

  @Post()
  create(@Body() dto: CreateInwardDto) {
    return this.inwards.create(dto);
  }

  @Get()
  list(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.inwards.list(p, ps);
  }
}
