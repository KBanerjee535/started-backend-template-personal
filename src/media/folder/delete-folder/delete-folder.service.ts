import { HttpStatus, SetMetadata, UseGuards } from '@nestjs/common';
import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import { Request } from 'express';
import { DeleteFolderInput } from './delete-folder.input.dto';

import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAppError } from 'src/shared/create-error/create-error';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { WorkspaceMemberShipGuard } from 'src/auth/workspace-membership.guard';
import { MemberShipValidationType } from 'src/auth/membership-validation-type.enum';
import { RoleGuard } from 'src/auth/role.guard';
import { PrivilegeGroup, PrivilegeName, SubscriptionFeature } from '@prisma/client';
import { DeleteFileService } from 'src/media/file/delete-file/delete-file.service';
import { SubscriptionGuard } from 'src/auth/subscription.guard';

@Resolver()
@UseGuards(JwtAuthGuard)
export class DeleteFolderService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly deleteFileService: DeleteFileService,
  ) {}

  @UseGuards(WorkspaceMemberShipGuard)
  @SetMetadata('memberShipValidationType', MemberShipValidationType.MEMBERSHIP_VALIDITY)
  @UseGuards(RoleGuard)
  @SetMetadata('privilegeGroup', PrivilegeGroup.MEDIA)
  @SetMetadata('privilegeName', PrivilegeName.DELETE)
  @UseGuards(SubscriptionGuard)
  @SetMetadata('subscriptionFeature', SubscriptionFeature.MEDIA)
  @Mutation(() => Boolean)
  async deleteFolder(
    @Context('req') req: Request,
    @Args('folderDeleteInput', { nullable: true }) folderDeleteInput: DeleteFolderInput,
  ): Promise<boolean> {
    const folder = await this.prismaService.folder.findUnique({
      where: {
        id: folderDeleteInput.id,
        deletedAt: folderDeleteInput.fromStash ? { not: null } : null,
        workspaceId: req.currentWorkspaceId,
      },
      include: {
        subFolders: {
          select: {
            files: true,
          },
        },
        files: true,
      },
    });

    if (!folder) {
      throw new CreateAppError({
        message: 'Folder not found',
        httpStatus: HttpStatus.NOT_FOUND,
      });
    }

    const files = folder?.files.concat(folder?.subFolders.flatMap((subFolder) => subFolder.files));
    files.forEach(async (file) => {
      this.deleteFileService.deleteFile({
        id: file.id,
        fromStash: folderDeleteInput.fromStash,
      });
    });
    try {
      if (folderDeleteInput.fromStash) {
        await this.prismaService.folder.deleteMany({
          where: {
            OR: [{ id: folderDeleteInput.id }, { parentId: folderDeleteInput.id }],
          },
        });
      } else {
        await this.prismaService.folder.updateMany({
          where: { OR: [{ id: folderDeleteInput.id }, { parentId: folderDeleteInput.id }] },
          data: { deletedAt: new Date() },
        });
      }

      return true;
    } catch (error) {
      throw new CreateAppError({
        message: 'Unable to Delete Folder',
        httpStatus: HttpStatus.NOT_FOUND,
        error,
      });
    }
  }
}
