import { Field, ObjectType, registerEnumType } from '@nestjs/graphql';
import { AppSettingGroup, AppSettingKey, AppType, ConfigDataType, EmailMethodEnum } from '@prisma/client';

registerEnumType(AppSettingGroup, {
  name: 'AppSettingGroup',
});

registerEnumType(EmailMethodEnum, {
  name: 'EmailMethodEnum',
});

registerEnumType(ConfigDataType, {
  name: 'ConfigDataType',
});

registerEnumType(AppType, {
  name: 'AppType',
});

@ObjectType()
export class GetSetting {
  @Field(() => String)
  id: string;

  @Field(() => AppSettingKey)
  key: AppSettingKey;

  @Field()
  value: string;

  @Field(() => String, { nullable: true })
  description?: string | null;

  @Field(() => AppSettingGroup)
  group: AppSettingGroup;

  @Field(() => ConfigDataType)
  configDataType: ConfigDataType;

  @Field(() => AppType)
  appType: AppType;

  @Field(() => Boolean, { nullable: true, defaultValue: false })
  isSecret?: boolean;

  @Field(() => EmailMethodEnum, { nullable: true })
  emailMethod: EmailMethodEnum | null;
}

@ObjectType()
export class GetSettingsGroupWise {
  @Field(() => AppSettingGroup)
  group: AppSettingGroup;

  @Field(() => [GetSetting])
  settings: GetSetting[];
}

@ObjectType()
export class GetSettingsAppWise {
  @Field(() => AppType)
  appType: AppType;

  @Field(() => [GetSettingsGroupWise])
  appTypeGroup: GetSettingsGroupWise[];
}

@ObjectType()
export class GetSettingsResponse {
  @Field(() => [GetSettingsAppWise])
  settings: GetSettingsAppWise[];

  @Field(() => EmailMethodEnum)
  emailMethod: EmailMethodEnum;
}
