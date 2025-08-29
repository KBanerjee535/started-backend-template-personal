import { CanActivate, ExecutionContext, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlContextType, GqlExecutionContext } from '@nestjs/graphql';
import { SubscriptionStatus } from '@prisma/client';
import { Request } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAppError } from 'src/shared/create-error/create-error';

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly reflector: Reflector,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = this.getRequest(context);
    const userId = request.user?.id;

    const subscriptionFeature = this.reflector.get<string>('subscriptionFeature', context.getHandler());

    if (!userId) {
      throw new CreateAppError({
        message: 'User not found',
        httpStatus: HttpStatus.NOT_FOUND,
      });
    }
    // find active subscription of this user
    const activeSubscription = await this.prismaService.subscription.findFirst({
      where: {
        status: SubscriptionStatus.ACTIVE,
        userId,
        endDate: {
          gte: new Date(),
        },
      },
      include: { plan: { include: { planInfo: true } } },
    });
    if (!activeSubscription) {
      throw new CreateAppError({
        message: 'Your subscription is expired, please renew your subscription',
        httpStatus: HttpStatus.FORBIDDEN,
      });
    }
    // check if this user has access to this feature
    const isFeatureEnabled = activeSubscription.plan.planInfo.some(
      (planInfo) => planInfo.feature === subscriptionFeature,
    );

    if (!isFeatureEnabled) {
      throw new CreateAppError({
        message: 'You do not have access to this feature, please upgrade your plan',
        httpStatus: HttpStatus.FORBIDDEN,
      });
    }
    return true;
  }

  private getRequest(context: ExecutionContext): Request {
    if (context.getType() === 'http') {
      return context.switchToHttp().getRequest();
    } else if (context.getType<GqlContextType>() === 'graphql') {
      const ctx = GqlExecutionContext.create(context);
      return ctx.getContext().req;
    } else if (context.getType() === 'ws') {
      return context.switchToWs().getClient().handshake;
    }
    throw new UnauthorizedException('Invalid context type');
  }
}
