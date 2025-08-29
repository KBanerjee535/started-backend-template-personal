import { Module } from '@nestjs/common';
import { GetSettingsService } from './get-settnigs/get-settings.service';
import { UpdateSettingsService } from './update-settings/update-settings.service';
import { UpdateSettingsController } from './update-settings/update-settings.controller';
import { AwsModule } from 'src/aws/aws.module';

@Module({
  imports: [AwsModule],
  controllers: [UpdateSettingsController],
  providers: [UpdateSettingsService, GetSettingsService],
})
export class AppSettingsModule {}
