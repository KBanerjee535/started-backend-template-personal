import {
  AppSettingGroup,
  AppSettingKey,
  AppType,
  ConfigDataType,
  EmailMethodEnum,
  Prisma,
  PrismaClient,
} from '@prisma/client';
const prismaClient = new PrismaClient();

export async function appSettingsSeed() {
  // Delete all posts
  await prismaClient.appSettings.deleteMany();
  const data: Prisma.AppSettingsCreateInput[] = [
    {
      key: AppSettingKey.SMTP_HOST,
      group: AppSettingGroup.SMTP,
      appType: AppType.BACKEND,
      value: 'smtp.gmail.com',
      emailMethod: EmailMethodEnum.SMTP,
    },
    {
      key: AppSettingKey.SMTP_PORT,
      group: AppSettingGroup.SMTP,
      appType: AppType.BACKEND,
      value: '587',
      emailMethod: EmailMethodEnum.SMTP,
    },
    {
      key: AppSettingKey.SMTP_USER,
      group: AppSettingGroup.SMTP,
      appType: AppType.BACKEND,
      value: 'Rj5Oe@example.com',
      emailMethod: EmailMethodEnum.SMTP,
    },
    {
      key: AppSettingKey.SMTP_PASSWORD,
      group: AppSettingGroup.SMTP,
      appType: AppType.BACKEND,
      value: 'smtp_password',
      emailMethod: EmailMethodEnum.SMTP,
    },
    {
      key: AppSettingKey.APP_NAME,
      group: AppSettingGroup.APP,
      appType: AppType.WEB,
      value: 'Nest Starter',
    },
    {
      key: AppSettingKey.APP_URL,
      group: AppSettingGroup.APP,
      appType: AppType.WEB,
      value: 'http://localhost:3000',
    },
    {
      key: AppSettingKey.APP_LOGO,
      group: AppSettingGroup.APP,
      appType: AppType.WEB,
      value:
        'https://nest-starter-app-public.s3.ap-south-1.amazonaws.com/appConfig/app_logo/ec41aef9-7d6c-42e0-9796-54c91e3ba8fb-home.jpg',
      fileKey: 'appConfig/app_logo/ec41aef9-7d6c-42e0-9796-54c91e3ba8fb-home.jpg',
      configDataType: ConfigDataType.FILE,
    },
    {
      key: AppSettingKey.MAINTENANCE_MODE,
      group: AppSettingGroup.OTHER,
      appType: AppType.WEB,
      value: 'Under maintenance',
    },
    {
      key: AppSettingKey.SES_KEY,
      group: AppSettingGroup.SES,
      appType: AppType.BACKEND,
      value: process.env.AWS_ACCESS_KEY_ID ?? 'ses_key',
    },
    {
      key: AppSettingKey.SES_SECRET,
      group: AppSettingGroup.SES,
      appType: AppType.BACKEND,
      value: process.env.AWS_SECRET_ACCESS_KEY ?? 'ses_secret',
    },
    {
      key: AppSettingKey.SES_REGION,
      group: AppSettingGroup.SES,
      appType: AppType.BACKEND,
      value: process.env.AWS_REGION ?? 'ap-south-1',
    },
    {
      key: AppSettingKey.OTHER,
      group: AppSettingGroup.OTHER,
      appType: AppType.MOBILE,
      value: 'Other',
    },
  ];
  await prismaClient.appSettings.createMany({
    data,
  });
}
