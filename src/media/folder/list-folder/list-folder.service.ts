import { Args, Context, Query } from '@nestjs/graphql';
import { Resolver } from '@nestjs/graphql';
import { SetMetadata, UseGuards } from '@nestjs/common';
import { Request } from 'express';

import { FolderListResponse } from './list-folder.response.dto';
import { ListFolderInput } from './list-folder.input.dto';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { Prisma, PrivilegeGroup, PrivilegeName } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { paginationInputTransformer } from 'src/shared/base-list/base-list-input-transform';
import { Order } from 'src/shared/base-list/base-list-input.dto';
import { WorkspaceMemberShipGuard } from 'src/auth/workspace-membership.guard';
import { MemberShipValidationType } from 'src/auth/membership-validation-type.enum';
import { RoleGuard } from 'src/auth/role.guard';

@Resolver()
@UseGuards(JwtAuthGuard)
export class ListFolderService {
  constructor(private readonly prisma: PrismaService) {}

  @UseGuards(WorkspaceMemberShipGuard)
  @SetMetadata('memberShipValidationType', MemberShipValidationType.MEMBERSHIP_VALIDITY)
  @UseGuards(RoleGuard)
  @SetMetadata('privilegeGroup', PrivilegeGroup.MEDIA)
  @SetMetadata('privilegeName', PrivilegeName.READ)
  @Query(() => FolderListResponse)
  async listFolder(
    @Context('req') req: Request,
    @Args('listFolderInput', { nullable: true }) listFolderInput: ListFolderInput,
  ): Promise<FolderListResponse> {
    let queryObject: Prisma.FolderWhereInput = {
      workspaceId: {
        equals: req.currentWorkspaceId,
      },
      name: {
        contains: listFolderInput?.name || undefined,
        mode: 'insensitive',
      },
      parentId: listFolderInput?.parentId ?? null,
      deletedAt: listFolderInput?.fromStash
        ? {
            not: {
              not: null,
            },
          }
        : null,
    };

    queryObject = {
      ...queryObject,
    };

    const postCount = await this.prisma.folder.count({
      where: queryObject,
    });

    const paginationMeta = paginationInputTransformer({
      page: listFolderInput?.page,
      pageSize: listFolderInput?.pageSize,
      totalRowCount: postCount,
    });

    let orderByQuery: any = {
      id: Order.ASC,
    };

    if (listFolderInput?.orderByField && listFolderInput?.orderBy) {
      orderByQuery = {
        [listFolderInput.orderByField as string]: listFolderInput.orderBy,
      };
    }

    const folder = await this.prisma.folder.findMany({
      skip: paginationMeta.skip,
      take: paginationMeta.perPage,
      orderBy: orderByQuery,
      where: queryObject,
      select: {
        name: true,
        id: true,
        parentId: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
        _count: { select: { subFolders: true } },
      },
    });
    const modifiedData =
      folder.map(({ _count, ...folder }) => ({ ...folder, subFoldersCount: _count.subFolders })) || [];

    return {
      folders: modifiedData,
      pagination: {
        currentPage: paginationMeta.page,
        totalPage: paginationMeta.totalPage,
        perPage: paginationMeta.perPage,
        totalRows: postCount,
      },
    };
  }
}
