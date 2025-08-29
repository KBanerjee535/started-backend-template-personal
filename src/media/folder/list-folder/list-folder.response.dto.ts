import { Field, ObjectType } from '@nestjs/graphql';
import { BaseListResponse } from 'src/shared/base-list/base-list-response.dto';
import { FolderResponse } from './folder-response.dto';

@ObjectType()
export class FolderListResponse {
  @Field(() => [FolderResponse]) folders: FolderResponse[];
  @Field(() => BaseListResponse) pagination: BaseListResponse;
}
