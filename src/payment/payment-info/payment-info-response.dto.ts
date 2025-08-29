import { Field, ObjectType } from '@nestjs/graphql';
import { IsOptional } from 'class-validator';

@ObjectType()
export class PaymentInfoResponse {
  @Field(() => String)
  planId: string;

  @Field(() => String)
  planName: string;

  @Field(() => Number)
  duration: number;

  @Field(() => Number)
  currentSubscriptionRemainingAmount: number;

  @Field(() => Number)
  newSubscriptionAmount: number;

  @Field(() => Number, { nullable: true })
  @IsOptional()
  totalAmountToPay?: number | null;

  @Field(() => String, { nullable: true })
  @IsOptional()
  currency?: string;

  @Field(() => Number, { nullable: true })
  @IsOptional()
  nextInstallmentDate?: number;

  @Field(() => Number, { nullable: true })
  @IsOptional()
  extendedDays?: number;

  @Field(() => String, { nullable: true })
  currentActivePlanId: string | null;
}
