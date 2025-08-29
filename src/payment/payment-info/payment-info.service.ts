import { HttpStatus, UseGuards } from '@nestjs/common';
import { Args, Context, Query, Resolver } from '@nestjs/graphql';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { PrismaService } from 'src/prisma/prisma.service';
import { Request } from 'express';
import { CreateAppError } from 'src/shared/create-error/create-error';
import { PaymentStatus, SubscriptionPlanType, SubscriptionStatus } from '@prisma/client';
import appEnv from 'src/env';
import { PaymentInfoResponse } from './payment-info-response.dto';

@UseGuards(JwtAuthGuard)
@Resolver()
export class PaymentInfoService {
  constructor(private readonly prismaService: PrismaService) {}

  @Query(() => PaymentInfoResponse)
  async paymentInfo(@Args('planId') planId: string, @Context('req') req: Request): Promise<PaymentInfoResponse> {
    const userId = req.user?.id;
    if (!userId) {
      throw new CreateAppError({
        httpStatus: HttpStatus.FORBIDDEN,
        message: 'Forbidden Resources',
      });
    }
    const subscriptionPlan = await this.prismaService.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!subscriptionPlan) {
      throw new CreateAppError({
        httpStatus: HttpStatus.NOT_FOUND,
        message: 'Plan not found',
      });
    } else if (subscriptionPlan.type === SubscriptionPlanType.TRIAL) {
      throw new CreateAppError({
        httpStatus: HttpStatus.BAD_REQUEST,
        message: 'Trial plan cannot be extended',
      });
    }

    // check if a current plan active and return left days, remaining amount and current active plan id
    const { remainingAmount, currentActivePlanId } = await this.getCurrentActivePlan(userId);
    const { newSubscriptionDays, newSubscriptionAmount } = this.nofOfDaysUptoCollectionDate(
      subscriptionPlan.price,
      subscriptionPlan.durationDays,
    );
    if (newSubscriptionAmount > remainingAmount) {
      // user has to pay (newSubscriptionAmount - remainingAmount) for newSubscriptionDays
      return {
        planId: planId,
        planName: subscriptionPlan.name,
        duration: newSubscriptionDays,
        currentSubscriptionRemainingAmount: remainingAmount,
        newSubscriptionAmount: newSubscriptionAmount,
        totalAmountToPay: newSubscriptionAmount - remainingAmount,
        currency: subscriptionPlan.currency,
        nextInstallmentDate: appEnv.PAYMENT_COLLECTION_DATE,
        currentActivePlanId: currentActivePlanId,
      };
    } else {
      // we will extend user's new plan limit in days accordingly and let user no need to pay
      const usersRemainingAmount = remainingAmount - newSubscriptionAmount;
      const extendedDays = this.getExtendedDuration(
        usersRemainingAmount,
        subscriptionPlan.price,
        subscriptionPlan.durationDays,
      );
      const newTotalDays = newSubscriptionDays + extendedDays;
      return {
        planId: planId,
        planName: subscriptionPlan.name,
        duration: newTotalDays,
        currentSubscriptionRemainingAmount: usersRemainingAmount,
        newSubscriptionAmount: newSubscriptionAmount,
        totalAmountToPay: null,
        extendedDays: extendedDays,
        currency: subscriptionPlan.currency,
        currentActivePlanId: currentActivePlanId,
      };
    }
  }

  private async getCurrentActivePlan(userId: string) {
    const currentWorkingPlan = await this.prismaService.subscription.findFirst({
      where: { userId, status: SubscriptionStatus.ACTIVE },
      include: { plan: true, payments: { where: { status: PaymentStatus.SUCCESS }, orderBy: { createdAt: 'desc' } } },
      orderBy: { createdAt: 'desc' },
    });
    if (!currentWorkingPlan) {
      return { remainingDays: 0, remainingAmount: 0, currentActivePlanId: null };
    }
    const remainingDays = Math.ceil((currentWorkingPlan.endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (remainingDays <= 0) {
      return { remainingDays: 0, remainingAmount: 0, currentActivePlanId: currentWorkingPlan.id };
    }
    const currentWorkingPlanPrice = currentWorkingPlan.payments?.[0]?.amount ?? currentWorkingPlan.plan.price;

    const currentWorkingPlanDuration = currentWorkingPlan.payments?.[0]?.amount
      ? (currentWorkingPlan.endDate.getTime() - currentWorkingPlan.startDate.getTime()) / (1000 * 60 * 60 * 24)
      : currentWorkingPlan.plan.durationDays;

    const remainingAmount = Math.round((currentWorkingPlanPrice * remainingDays) / currentWorkingPlanDuration);
    return { remainingDays, remainingAmount, currentActivePlanId: currentWorkingPlan.id };
  }

  private nofOfDaysUptoCollectionDate(amount: number, duration: number) {
    const date = new Date();
    const targetDate = new Date(date.getFullYear(), date.getMonth() + 1, appEnv.PAYMENT_COLLECTION_DATE); // 6th of next month
    const daysLeft = Math.ceil((targetDate.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)); // days left to 6th of next month

    const perDayAmount = amount / duration; // amount per day

    return {
      newSubscriptionAmount: Math.floor(perDayAmount * daysLeft), // final Amount to pay
      newSubscriptionDays: daysLeft, // final no of days for user is subscribing
    };
  }

  private getExtendedDuration(remainingAmount: number, price: number, duration: number) {
    const perDayAmount = price / duration; // per day amount of new plan
    return Math.round(remainingAmount / perDayAmount);
  }
}
