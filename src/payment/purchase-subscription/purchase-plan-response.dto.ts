import { Field, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { SubscriptionStatus } from '@prisma/client';
import { IsInt } from 'class-validator';

registerEnumType(SubscriptionStatus, {
  name: 'SubscriptionStatus',
});

@ObjectType()
export class UserInfoForPayment {
  @Field(() => String)
  name: string;

  @Field(() => String)
  contact: string;
}

@ObjectType()
export class PurchasePlanResponse {
  @Field(() => String, { nullable: true })
  transactionId?: string;

  @Field(() => Int, { nullable: true })
  @IsInt()
  amount?: number;

  @Field(() => String, { nullable: true })
  currency?: string;

  @Field(() => UserInfoForPayment, { nullable: true })
  prefill?: UserInfoForPayment;

  @Field(() => String)
  message: string;
}
