import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import { UpdateFolderInput } from './update-folder.input.dto';
import { Request } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';
import { SetMetadata, UseGuards } from '@nestjs/common';
import { RoleGuard } from 'src/auth/role.guard';
import { MemberShipValidationType } from 'src/auth/membership-validation-type.enum';
import { PrivilegeGroup, PrivilegeName, SubscriptionFeature } from '@prisma/client';
import { WorkspaceMemberShipGuard } from 'src/auth/workspace-membership.guard';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { SubscriptionGuard } from 'src/auth/subscription.guard';

@Resolver()
@UseGuards(JwtAuthGuard)
export class UpdateFolderService {
  constructor(private readonly prismaService: PrismaService) {}

  @UseGuards(WorkspaceMemberShipGuard)
  @SetMetadata('memberShipValidationType', MemberShipValidationType.MEMBERSHIP_VALIDITY)
  @UseGuards(RoleGuard)
  @SetMetadata('privilegeGroup', PrivilegeGroup.MEDIA)
  @SetMetadata('privilegeName', PrivilegeName.UPDATE)
  @UseGuards(SubscriptionGuard)
  @SetMetadata('subscriptionFeature', SubscriptionFeature.MEDIA)
  @Mutation(() => Boolean)
  async updateFolder(
    @Context('req') req: Request,
    @Args('updateFolderInput') updateFolderInput: UpdateFolderInput,
  ): Promise<boolean> {
    if (updateFolderInput.parentId === updateFolderInput.id) {
      throw new Error('ParentId and id cannot be same');
    }

    const folderExists = await this.prismaService.folder.findFirst({
      where: {
        name: updateFolderInput.name,
        workspaceId: req.currentWorkspaceId,
        parentId: updateFolderInput.parentId,
      },
    });
    if (folderExists && !folderExists.parentId) {
      throw new Error('Folder already exists');
    }

    await this.prismaService.folder.update({
      where: { id: updateFolderInput.id },
      data: { name: updateFolderInput.name, parentId: updateFolderInput.parentId },
    });

    return true;
  }
}
