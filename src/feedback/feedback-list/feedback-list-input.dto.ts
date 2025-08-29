import { Field, InputType, registerEnumType } from '@nestjs/graphql';
import { BaseListInput } from 'src/shared/base-list/base-list-input.dto';

export enum FeedbackListOrderByField {
  title = 'name',
  createdAt = 'createdAt',
}

registerEnumType(FeedbackListOrderByField, {
  name: 'FeedbackListOrderByField',
});

@InputType()
export class FeedbackListInput extends BaseListInput {
  @Field(() => String, { nullable: true })
  title: string;

  @Field(() => FeedbackListOrderByField, {
    nullable: true,
  })
  orderByField?: FeedbackListOrderByField;
}
