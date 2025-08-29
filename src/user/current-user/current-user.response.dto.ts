import { Field, ObjectType, registerEnumType } from '@nestjs/graphql';
import { SubscriptionFeature, SubscriptionPlanType, UserType } from '@prisma/client';

registerEnumType(SubscriptionPlanType, {
  name: 'SubscriptionPlanType',
});

registerEnumType(SubscriptionFeature, {
  name: 'SubscriptionFeature',
});

@ObjectType()
class PlanInfo {
  @Field(() => String)
  id: string;

  @Field(() => SubscriptionFeature, { nullable: true })
  feature: SubscriptionFeature | null;

  @Field(() => String)
  title: string;
}

@ObjectType()
class CurrentUserWorkspace {
  @Field(() => String)
  id: string;

  @Field(() => String)
  name: string;
}

@ObjectType()
export class ActiveSubscription {
  @Field(() => String)
  id: string;

  @Field(() => Date)
  startDate: Date;

  @Field(() => Date)
  endDate: Date;

  @Field(() => Date)
  createdAt: Date;

  @Field(() => String)
  planName: string;

  @Field(() => String)
  planId: string;

  @Field(() => SubscriptionPlanType)
  planType: SubscriptionPlanType;

  @Field(() => [PlanInfo])
  planInfo: PlanInfo[];
}

@ObjectType()
export class CurrentUserResponse {
  @Field(() => String)
  email: string;

  @Field(() => String, { nullable: true })
  name: string | null;

  @Field(() => String)
  id: string;

  @Field(() => String, { nullable: true })
  profileImage: string | null;

  @Field(() => String, { nullable: true })
  userType: UserType;

  @Field(() => Number)
  sessionCount: number;

  @Field(() => [CurrentUserWorkspace])
  workspace: CurrentUserWorkspace[];

  @Field(() => ActiveSubscription, { nullable: true })
  activeSubscription: ActiveSubscription | null;
}
