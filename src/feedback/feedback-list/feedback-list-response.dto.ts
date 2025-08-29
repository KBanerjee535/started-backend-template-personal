import { Field, ObjectType } from '@nestjs/graphql';
import { BaseListResponse } from 'src/shared/base-list/base-list-response.dto';

@ObjectType()
export class FeedbackResponse {
  @Field(() => String)
  id: string;

  @Field(() => String)
  title: string;

  @Field(() => String)
  description: string;

  @Field(() => Date)
  createdAt: Date;
}

@ObjectType()
export class FeedbackListResponse {
  @Field(() => [FeedbackResponse])
  feedbacks: FeedbackResponse[];

  @Field(() => BaseListResponse)
  pagination: BaseListResponse;
}
