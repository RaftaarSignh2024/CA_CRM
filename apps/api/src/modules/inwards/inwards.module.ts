import { Module } from '@nestjs/common';
import { InwardsController } from './inwards.controller';
import { InwardsService } from './inwards.service';

@Module({
  controllers: [InwardsController],
  providers: [InwardsService],
})
export class InwardsModule {}
