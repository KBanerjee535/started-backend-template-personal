import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class CreateFeedbackResponse {
  @Field(() => String)
  id: string;

  @Field(() => String)
  message: string;
}
