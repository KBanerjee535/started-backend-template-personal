import { InputType, Field, registerEnumType } from '@nestjs/graphql';
import { AppSettingGroup, AppSettingKey, AppType, ConfigDataType, EmailMethodEnum } from '@prisma/client';
import { IsEnum, IsString, IsOptional, IsBoolean, IsUUID } from 'class-validator';

registerEnumType(AppSettingKey, {
  name: 'AppSettingKey',
  description: 'The available settings keys in the application',
});

@InputType()
class UpdateSetting {
  @Field()
  @IsString()
  @IsUUID()
  id: string;

  @Field(() => AppSettingKey)
  @IsEnum(AppSettingKey)
  key: AppSettingKey;

  @Field(() => AppSettingGroup)
  @IsEnum(AppSettingGroup)
  group: AppSettingGroup;

  @Field()
  @IsString()
  value: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  description?: string;

  @Field(() => AppType)
  @IsEnum(AppType)
  appType: AppType;

  @Field(() => ConfigDataType)
  @IsEnum(ConfigDataType)
  configDataType: ConfigDataType;

  @Field({ nullable: true, defaultValue: false })
  @IsBoolean()
  @IsOptional()
  isSecret?: boolean;
}
@InputType()
export class UpdateSettingsInput {
  @Field(() => [UpdateSetting])
  settings: UpdateSetting[];

  @Field(() => EmailMethodEnum)
  @IsEnum(EmailMethodEnum)
  emailMethod: EmailMethodEnum;
}
