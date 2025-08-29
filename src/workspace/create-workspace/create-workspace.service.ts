import { HttpStatus, SetMetadata, UseGuards } from '@nestjs/common';
import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import { PrivilegeGroup, PrivilegeName } from '@prisma/client';
import { Request } from 'express';

import { CreateWorkspaceResponse } from './create-workspace-response.dto';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { RoleGuard } from 'src/auth/role.guard';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateWorkspaceInput } from './create-workspace-input.dto';
import { CreateAppError } from 'src/shared/create-error/create-error';

@UseGuards(JwtAuthGuard)
@Resolver()
export class CreateWorkspaceService {
  constructor(private readonly prisma: PrismaService) {}

  @Mutation(() => CreateWorkspaceResponse)
  @UseGuards(RoleGuard)
  @SetMetadata('privilegeGroup', PrivilegeGroup.WORKSPACE)
  @SetMetadata('privilegeName', PrivilegeName.CREATE)
  async createWorkspace(
    @Args('createWorkspaceInput') createWorkspaceInput: CreateWorkspaceInput,
    @Context('req') req: Request,
  ): Promise<CreateWorkspaceResponse> {
    if (!req.user?.id) {
      throw new CreateAppError({
        message: 'user id not found',
        httpStatus: HttpStatus.NOT_FOUND,
      });
    }
    const workspace = await this.prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.create({
        data: {
          name: createWorkspaceInput.name,
        },
      });

      await tx.workspaceMembership.create({
        data: {
          userId: req.user?.id ?? '',
          workspaceId: workspace.id,
          isAccepted: true,
          isOwner: true,
        },
      });
      return workspace;
    });
    return workspace;
  }
}
