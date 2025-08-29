import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class FolderResponse {
  @Field(() => String) name: string;
  @Field(() => String) id: string;
  @Field(() => String, { nullable: true }) parentId: string | null;
  @Field(() => Number) subFoldersCount: number;

  @Field(() => Date) createdAt: Date;
  @Field(() => Date) updatedAt: Date;
  @Field(() => Date, { nullable: true }) deletedAt: Date | null;
}
