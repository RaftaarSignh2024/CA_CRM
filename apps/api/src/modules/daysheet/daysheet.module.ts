import { Module } from '@nestjs/common';
import { DaySheetController } from './daysheet.controller';
import { DaySheetService } from './daysheet.service';

@Module({
  controllers: [DaySheetController],
  providers: [DaySheetService],
})
export class DaySheetModule {}

