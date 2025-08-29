import { Field, InputType, registerEnumType } from '@nestjs/graphql';
import { PaymentGateway } from '@prisma/client';

registerEnumType(PaymentGateway, {
  name: 'PaymentGateway',
});

@InputType()
export class PurchasePlanInput {
  @Field(() => String)
  planId: string;

  @Field(() => PaymentGateway, { nullable: true })
  paymentGateway?: PaymentGateway;

  @Field(() => String, { nullable: true })
  currency?: string;

  @Field(() => Number)
  duration: number;

  @Field(() => Number, { nullable: true })
  amount?: number;
}
