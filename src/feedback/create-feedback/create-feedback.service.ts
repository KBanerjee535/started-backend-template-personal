import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateFeedbackResponse } from './create-feedback-response.dto';
import { CreateFeedbackInput } from './create-feedback-input.dto';
import { HttpStatus, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { Request } from 'express';
import { CreateAppError } from 'src/shared/create-error/create-error';
import { SubscriptionPlanType, SubscriptionStatus } from '@prisma/client';

@UseGuards(JwtAuthGuard)
@Resolver()
export class CreateFeedbackService {
  constructor(private readonly prismaService: PrismaService) {}

  @Mutation(() => CreateFeedbackResponse)
  async createFeedback(
    @Args('createFeedbackInput') input: CreateFeedbackInput,
    @Context('req') req: Request,
  ): Promise<CreateFeedbackResponse> {
    const userId = req.user?.id;
    if (!userId) {
      throw new CreateAppError({
        message: 'User not found',
        httpStatus: HttpStatus.FORBIDDEN,
      });
    }
    const feedback = await this.prismaService.feedback.create({
      data: {
        ...input,
        userId,
      },
    });
    const anyActiveSubscription = await this.prismaService.subscription.findFirst({
      where: {
        userId,
        status: SubscriptionStatus.ACTIVE,
      },
      include: { plan: true },
    });
    const trailSubscription = await this.prismaService.subscription.findFirst({
      where: {
        userId,
        plan: { type: SubscriptionPlanType.TRIAL },
      },
      include: { plan: true },
    });
    if (!anyActiveSubscription && trailSubscription) {
      await this.prismaService.subscription.update({
        where: { id: trailSubscription.id },
        data: {
          planId: trailSubscription.planId,
          status: SubscriptionStatus.ACTIVE,
          startDate: new Date(),
          endDate: new Date(Date.now() + trailSubscription.plan.durationDays * 24 * 60 * 60 * 1000),
        },
      });
      return {
        id: feedback.id,
        message: 'Trail Plan activated successfully',
      };
    }

    return {
      id: feedback.id,
      message: 'Your feedback is submitted but trail plan can not be activated as you have already an active plan',
    };
  }
}
