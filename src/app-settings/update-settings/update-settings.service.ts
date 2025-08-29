import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdateSettingsResponse } from './update-settings.response.dto';
import { UpdateSettingsInput } from './update-settings.input.dto';
import { decrypt, encrypt } from 'src/lib/encryption';
import { ConfigDataType, EmailMethodEnum } from '@prisma/client';
import { MailerService } from 'src/mailer/mailer.service';

@Resolver()
export class UpdateSettingsService {
  constructor(
    private readonly prismService: PrismaService,
    private readonly mailerService: MailerService,
  ) {}

  @Mutation(() => UpdateSettingsResponse)
  async updateSettings(
    @Args('updateSettingsInput') updateSettingsInput: UpdateSettingsInput,
  ): Promise<UpdateSettingsResponse> {
    const { emailMethod, settings } = updateSettingsInput;
    for (const setting of settings) {
      const { id, configDataType, ...rest } = setting;
      let value = setting.value;
      const existingSetting = await this.prismService.appSettings.findUnique({
        where: { id },
      });
      if (existingSetting?.isSecret && setting.isSecret) {
        value = existingSetting.value;
      } else if (existingSetting?.isSecret && !setting.isSecret) {
        value = decrypt(existingSetting.value);
      } else if (!existingSetting?.isSecret && setting.isSecret) {
        value = encrypt(value);
      }

      await this.prismService.appSettings.update({
        where: { id },
        data: {
          ...rest,
          ...((emailMethod === EmailMethodEnum.SES && rest.group === EmailMethodEnum.SES) ||
          (emailMethod === EmailMethodEnum.SMTP && rest.group === EmailMethodEnum.SMTP)
            ? { emailMethod: emailMethod }
            : { emailMethod: null }),
          ...(configDataType === ConfigDataType.TEXT ? { value } : {}),
        },
      });
    }
    // reload the app settings in email service
    this.mailerService.refreshSettings();
    return {
      message: 'Settings updated successfully',
      success: true,
    };
  }
}
