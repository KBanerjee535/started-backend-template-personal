import { Args, Context, Query, Resolver } from '@nestjs/graphql';
import { PrismaService } from 'src/prisma/prisma.service';
import { ListSubscriptionPlanInput } from './list-subscription-plan-input.dto';
import { Prisma, SubscriptionStatus } from '@prisma/client';
import { paginationInputTransformer } from 'src/shared/base-list/base-list-input-transform';
import { Order } from 'src/shared/base-list/base-list-input.dto';
import { ListSubscriptionPlanResponse } from './list-subscription-plan-response.dto';
import { UseGuards } from '@nestjs/common';
import { JwtOptionalGuard } from 'src/auth/jwt-optional.guard';
import { Request } from 'express';

@Resolver()
export class ListSubscriptionPlanService {
  constructor(private readonly prisma: PrismaService) {}

  @UseGuards(JwtOptionalGuard)
  @Query(() => ListSubscriptionPlanResponse)
  async listSubscriptionPlan(
    @Args('listSubscriptionPlanInput')
    listSubscriptionPlanInput: ListSubscriptionPlanInput,
    @Context('req') req: Request,
  ): Promise<ListSubscriptionPlanResponse> {
    try {
      const userId = req.user?.id ?? null;
      const queryObject: Prisma.SubscriptionPlanWhereInput = {
        name: {
          contains: listSubscriptionPlanInput?.name || undefined,
          mode: 'insensitive',
        },
        deletedAt: listSubscriptionPlanInput?.fromStash
          ? {
              not: {
                not: null,
              },
            }
          : null,
      };

      const subscriptionPlanCount = await this.prisma.subscriptionPlan.count({
        where: queryObject,
      });
      const paginationMeta = paginationInputTransformer({
        page: listSubscriptionPlanInput?.page,
        pageSize: listSubscriptionPlanInput?.pageSize,
        totalRowCount: subscriptionPlanCount,
      });

      let orderByQuery: any = {
        id: Order.DESC,
      };

      if (listSubscriptionPlanInput?.orderByField && listSubscriptionPlanInput?.orderBy) {
        orderByQuery = {
          [listSubscriptionPlanInput.orderByField as string]: listSubscriptionPlanInput.orderBy,
        };
      }

      const subscriptionPlanList = await this.prisma.subscriptionPlan.findMany({
        skip: paginationMeta.skip,
        take: paginationMeta.perPage,
        where: queryObject,
        orderBy: orderByQuery,
        include: {
          ...(userId
            ? {
                subscriptions: {
                  where: {
                    userId,
                    status: SubscriptionStatus.ACTIVE,
                    endDate: { gte: new Date() },
                  },
                },
              }
            : {}),
        },
      });
      const modifiedData = subscriptionPlanList.map(({ subscriptions, ...rest }) => ({
        ...rest,
        isActivatedForUser: !!subscriptions?.length,
      }));
      return {
        subscriptionPlans: modifiedData,
        pagination: {
          currentPage: paginationMeta.page,
          totalPage: paginationMeta.totalPage,
          perPage: paginationMeta.perPage,
          totalRows: subscriptionPlanCount,
        },
      };
    } catch (error) {
      throw error;
    }
  }
}
