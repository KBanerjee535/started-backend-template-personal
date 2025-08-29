import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class FileFolderLinkInput {
  @Field(() => String)
  fileId: string;

  @Field(() => String)
  folderId: string;
}
