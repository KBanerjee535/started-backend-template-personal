import { Query, Resolver } from '@nestjs/graphql';
import { GetSettingsResponse } from './get-settings.response.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { UseGuards, SetMetadata } from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { RoleGuard } from 'src/auth/role.guard';
import { AppSettingGroup, AppSettings, AppType, EmailMethodEnum, PrivilegeGroup, PrivilegeName } from '@prisma/client';

@Resolver()
@UseGuards(JwtAuthGuard)
export class GetSettingsService {
  constructor(private prisma: PrismaService) {}

  @Query(() => GetSettingsResponse)
  @UseGuards(RoleGuard)
  @SetMetadata('privilegeGroup', PrivilegeGroup.APP_SETTINGS)
  @SetMetadata('privilegeName', PrivilegeName.READ)
  async getSettings(): Promise<GetSettingsResponse> {
    const settings = await this.prisma.appSettings.findMany();
    const smtpFilter = settings.filter((setting) => setting.emailMethod !== null);
    const isSmtp = smtpFilter.every((setting) => setting.emailMethod === EmailMethodEnum.SMTP);

    const groupedData = settings.reduce(
      (acc, curr: AppSettings) => {
        if (!acc[curr.appType]) {
          acc[curr.appType] = [];
        }
        const group = acc[curr.appType].find((g) => g.group === curr.group);
        if (group) {
          group.settings.push({ ...curr, value: curr.isSecret ? '********' : curr.value });
        } else {
          acc[curr.appType].push({
            group: curr.group,
            settings: [{ ...curr, value: curr.isSecret ? '********' : curr.value }],
          });
        }
        return acc;
      },
      {} as Record<AppType, Array<{ group: AppSettingGroup; settings: AppSettings[] }>>,
    );

    const modifiedData = Object.entries(groupedData).map(([appType, appTypeGroup]) => ({
      appType: appType as AppType,
      appTypeGroup,
    }));

    return {
      settings: modifiedData,
      emailMethod: isSmtp ? EmailMethodEnum.SMTP : EmailMethodEnum.SES,
    };
  }
}
