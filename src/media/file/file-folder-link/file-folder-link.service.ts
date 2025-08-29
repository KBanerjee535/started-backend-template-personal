import { HttpStatus, SetMetadata, UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { PrismaService } from 'src/prisma/prisma.service';
import { FileFolderLinkInput } from './file-folder-link.input';
import { CreateAppError } from 'src/shared/create-error/create-error';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { WorkspaceMemberShipGuard } from 'src/auth/workspace-membership.guard';
import { MemberShipValidationType } from 'src/auth/membership-validation-type.enum';
import { RoleGuard } from 'src/auth/role.guard';
import { PrivilegeGroup, PrivilegeName } from '@prisma/client';

@Resolver()
@UseGuards(JwtAuthGuard)
@UseGuards(WorkspaceMemberShipGuard)
@SetMetadata('memberShipValidationType', MemberShipValidationType.MEMBERSHIP_VALIDITY)
@UseGuards(RoleGuard)
@SetMetadata('privilegeGroup', PrivilegeGroup.MEDIA)
@SetMetadata('privilegeName', PrivilegeName.UPDATE)
export class FileFolderLinkService {
  constructor(private readonly prismaService: PrismaService) {}

  @Query(() => Boolean)
  async linkFileToFolder(
    @Args('fileFolderLinkInput')
    fileFolderLinkInput: FileFolderLinkInput,
  ): Promise<boolean> {
    try {
      const folder = await this.prismaService.folder.findUnique({
        where: { id: fileFolderLinkInput.folderId },
      });

      const file = await this.prismaService.file.findUnique({
        where: { id: fileFolderLinkInput.fileId },
      });

      if (!file) {
        throw new CreateAppError({
          message: 'File not found',
          httpStatus: HttpStatus.NOT_FOUND,
        });
      }

      if (!folder) {
        throw new CreateAppError({
          message: 'Folder not found',
          httpStatus: HttpStatus.NOT_FOUND,
        });
      }

      if (file.folderId === folder.id) {
        throw new CreateAppError({
          message: 'File is already in this folder',
          httpStatus: HttpStatus.NOT_FOUND,
        });
      }

      await this.prismaService.file.update({
        where: { id: fileFolderLinkInput.fileId },
        data: { folderId: fileFolderLinkInput.folderId },
      });

      return true;
    } catch (error) {
      throw new CreateAppError({
        message: error.message,
        httpStatus: HttpStatus.NOT_FOUND,
        error,
      });
    }
  }
}
