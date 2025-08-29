import { Args, Query, Resolver } from '@nestjs/graphql';
import { PrismaService } from 'src/prisma/prisma.service';
import { FeedbackListResponse } from './feedback-list-response.dto';
import { FeedbackListInput } from './feedback-list-input.dto';
import { Prisma } from '@prisma/client';
import { paginationInputTransformer } from 'src/shared/base-list/base-list-input-transform';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Resolver()
export class FeedbackListService {
  constructor(private readonly prismaService: PrismaService) {}

  @Query(() => FeedbackListResponse)
  async getFeedbackList(@Args('feedbackListInput') input: FeedbackListInput): Promise<FeedbackListResponse> {
    try {
      const queryObject: Prisma.FeedbackWhereInput = {
        title: {
          contains: input?.title || undefined,
          mode: 'insensitive',
        },
        deletedAt: input?.fromStash
          ? {
              not: {
                not: null,
              },
            }
          : null,
      };

      const feedbackCount = await this.prismaService.feedback.count({ where: queryObject });
      const paginationMeta = paginationInputTransformer({
        page: input?.page,
        pageSize: input?.pageSize,
        totalRowCount: feedbackCount,
      });

      let orderByQuery: any = {};

      if (input?.orderByField && input?.orderBy) {
        orderByQuery = {
          [input.orderByField as string]: input.orderBy,
        };
      }

      const feedbackList = await this.prismaService.feedback.findMany({
        skip: paginationMeta.skip,
        take: paginationMeta.perPage,
        where: queryObject,
        orderBy: orderByQuery,
      });
      return {
        feedbacks: feedbackList,
        pagination: {
          currentPage: paginationMeta.page,
          totalPage: paginationMeta.totalPage,
          perPage: paginationMeta.perPage,
          totalRows: feedbackCount,
        },
      };
    } catch (error) {
      throw error;
    }
  }
}
