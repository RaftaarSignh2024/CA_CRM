import { Module } from '@nestjs/common';
import { DscService } from './dsc.service';
import { DscController } from './dsc.controller';

@Module({
  controllers: [DscController],
  providers: [DscService],
  exports: [DscService],
})
export class DscModule {}
