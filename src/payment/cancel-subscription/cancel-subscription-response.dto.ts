import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class CancelSubscriptionResponse {
  @Field(() => Boolean)
  success: boolean;

  @Field(() => String)
  message: string;
}
