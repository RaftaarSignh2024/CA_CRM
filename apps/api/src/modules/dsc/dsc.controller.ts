import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { DscService } from './dsc.service';
import { CreateDscDto } from './dto/create-dsc.dto';

@Controller('dsc')
@UseGuards(AuthGuard('jwt'))
export class DscController {
  constructor(private readonly dscService: DscService) {}

  @Post()
  create(@Body() data: CreateDscDto) {
    return this.dscService.create(data);
  }

  @Get()
  list(@Query() query: any) {
    return this.dscService.list(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.dscService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() data: any) {
    return this.dscService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.dscService.remove(id);
  }

  @Post(':id/usage')
  recordUsage(@Param('id') id: string, @Body() data: { purpose: string }) {
    return this.dscService.recordUsage(id, data.purpose);
  }
}
