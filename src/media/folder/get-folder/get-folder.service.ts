import { Args, Context, Query, Resolver } from '@nestjs/graphql';
import { SetMetadata, UseGuards } from '@nestjs/common';
import { Request } from 'express';

import { GetFolderResponse } from './get-folder-response.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { GetFolderInput } from './get-folder.input.dto';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { WorkspaceMemberShipGuard } from 'src/auth/workspace-membership.guard';
import { MemberShipValidationType } from 'src/auth/membership-validation-type.enum';
import { RoleGuard } from 'src/auth/role.guard';
import { PrivilegeGroup, PrivilegeName } from '@prisma/client';

@Resolver()
@UseGuards(JwtAuthGuard)
export class GetFolderService {
  constructor(private readonly prisma: PrismaService) {}

  @UseGuards(WorkspaceMemberShipGuard)
  @SetMetadata('memberShipValidationType', MemberShipValidationType.MEMBERSHIP_VALIDITY)
  @UseGuards(RoleGuard)
  @SetMetadata('privilegeGroup', PrivilegeGroup.MEDIA)
  @SetMetadata('privilegeName', PrivilegeName.READ)
  @Query(() => GetFolderResponse)
  async getFolder(@Context('req') req: Request, @Args('getFolderInput') getFolderInput: GetFolderInput) {
    const folder = await this.prisma.folder.findUnique({
      where: {
        id: getFolderInput.id,
        workspaceId: req.currentWorkspaceId,
      },
      include: {
        files: true,
      },
    });

    if (!folder) {
      throw new Error('Folder not found');
    }

    return folder;
  }
}
