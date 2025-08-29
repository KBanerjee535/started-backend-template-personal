import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import { SetMetadata, UseGuards } from '@nestjs/common';
import { Request } from 'express';

import { PrismaService } from 'src/prisma/prisma.service';
import { CreateFolderInput } from './create-folder.input.dto';
import { CreateFolderResponse } from './create-folder.response.dto';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { WorkspaceMemberShipGuard } from 'src/auth/workspace-membership.guard';
import { MemberShipValidationType } from 'src/auth/membership-validation-type.enum';
import { RoleGuard } from 'src/auth/role.guard';
import { PrivilegeGroup, PrivilegeName, SubscriptionFeature } from '@prisma/client';
import { SubscriptionGuard } from 'src/auth/subscription.guard';

@Resolver()
@UseGuards(JwtAuthGuard)
export class CreateFolderService {
  constructor(private readonly prismaService: PrismaService) {}
  @UseGuards(WorkspaceMemberShipGuard)
  @SetMetadata('memberShipValidationType', MemberShipValidationType.MEMBERSHIP_VALIDITY)
  @UseGuards(RoleGuard)
  @SetMetadata('privilegeGroup', PrivilegeGroup.MEDIA)
  @SetMetadata('privilegeName', PrivilegeName.CREATE)
  @UseGuards(SubscriptionGuard)
  @SetMetadata('subscriptionFeature', SubscriptionFeature.MEDIA)
  @Mutation(() => CreateFolderResponse)
  async createFolder(
    @Context('req') req: Request,
    @Args('createFolderInput', { nullable: true }) createFolderInput: CreateFolderInput,
  ) {
    const folderExists = await this.prismaService.folder.findFirst({
      where: {
        name: createFolderInput.name,
        workspaceId: req.currentWorkspaceId,
        parentId: createFolderInput.parentId,
      },
    });

    if (folderExists) {
      throw new Error('Folder already exists');
    }

    const folder = await this.prismaService.folder.create({
      data: {
        ...createFolderInput,
        authorId: req.user?.id || '',
        workspaceId: req.currentWorkspaceId,
      },
    });

    return folder;
  }
}
