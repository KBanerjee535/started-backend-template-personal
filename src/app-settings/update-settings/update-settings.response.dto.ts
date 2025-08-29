import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class UpdateSettingsResponse {
  @Field(() => Boolean)
  success: boolean;

  @Field(() => String)
  message: string;
}
