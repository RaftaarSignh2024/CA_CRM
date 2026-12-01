import { Module } from '@nestjs/common';
import { OutwardsController } from './outwards.controller';
import { OutwardsService } from './outwards.service';

@Module({
  controllers: [OutwardsController],
  providers: [OutwardsService],
})
export class OutwardsModule {}
