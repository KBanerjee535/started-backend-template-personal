import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SchedulersService } from './schedulers.service';

@Module({
  imports: [ScheduleModule.forRoot()],
  providers: [SchedulersService],
})
export class SchedulersModule {}
