import { Module } from '@nestjs/common';
import { InwardLocationsController } from './inward-locations.controller';
import { InwardLocationsService } from './inward-locations.service';

@Module({
  controllers: [InwardLocationsController],
  providers: [InwardLocationsService],
})
export class InwardLocationsModule {}

