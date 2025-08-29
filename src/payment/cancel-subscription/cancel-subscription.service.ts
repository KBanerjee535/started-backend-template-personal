import { HttpStatus, UseGuards } from '@nestjs/common';
import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { PrismaService } from 'src/prisma/prisma.service';
import { CancelSubscriptionResponse } from './cancel-subscription-response.dto';
import { Request } from 'express';
import { CreateAppError } from 'src/shared/create-error/create-error';
import { PaymentGateway, SubscriptionPlanType, SubscriptionStatus } from '@prisma/client';
import { RazorpayService } from '../razorpay/razorpay.service';
import { MailerService } from 'src/mailer/mailer.service';

@UseGuards(JwtAuthGuard)
@Resolver()
export class CancelSubscriptionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly razorpayService: RazorpayService,
    private readonly mailerService: MailerService,
  ) {}

  @Mutation(() => CancelSubscriptionResponse)
  async cancelSubscription(
    @Args('planId') planId: string,
    @Context('req') req: Request,
  ): Promise<CancelSubscriptionResponse> {
    const userId = req.user?.id;
    if (!userId) {
      throw new CreateAppError({
        message: 'User not found',
        httpStatus: HttpStatus.NOT_FOUND,
      });
    }

    const subscription = await this.prisma.subscription.findFirst({
      where: { userId, planId, status: SubscriptionStatus.ACTIVE },
      include: { plan: true, payments: { orderBy: { createdAt: 'desc' } } },
    });

    if (!subscription) {
      throw new CreateAppError({
        message: 'Subscription not found',
        httpStatus: HttpStatus.NOT_FOUND,
      });
    } else if (subscription.plan.type === SubscriptionPlanType.TRIAL) {
      throw new CreateAppError({
        message: 'Trail subscription cannot be cancelled',
        httpStatus: HttpStatus.NOT_FOUND,
      });
    }
    const timeLeft = subscription.endDate.getTime() - Date.now();
    if (timeLeft <= 0) {
      await this.prisma.subscription.update({
        where: { id: subscription.id },
        data: { status: SubscriptionStatus.EXPIRED },
      });
      return {
        success: false,
        message: 'Your Subscription is already expired',
      };
    }
    if (!subscription.payments[0].paymentId) {
      throw new CreateAppError({
        message: 'Payment not found',
        httpStatus: HttpStatus.NOT_FOUND,
      });
    }
    const noOfDays = Math.ceil(timeLeft / (1000 * 60 * 60 * 24));
    const validity =
      Math.ceil(subscription.endDate.getTime() - subscription.startDate.getTime()) / (1000 * 60 * 60 * 24);
    const refundAmount = (subscription.payments[0].amount * noOfDays) / validity;

    // initiate refund
    if (subscription.payments[0].gateway === PaymentGateway.RAZORPAY) {
      const refund = await this.razorpayService.initiateRefund({
        paymentId: subscription.payments[0].paymentId,
        amount: refundAmount * 100,
      });
      if (refund.status === 'failed') {
        throw new CreateAppError({
          message: 'Refund failed',
          httpStatus: HttpStatus.NOT_FOUND,
        });
      }
    }

    const updatedSubscription = await this.prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: SubscriptionStatus.CANCELED },
      include: { user: true, plan: true },
    });
    // send email
    await this.mailerService.sendMail({
      to: updatedSubscription.user.email,
      subject: `You have cancelled your ${updatedSubscription.user.name} plan.`,
      templateName: 'subscription-cancel',
      context: {
        name: updatedSubscription.user.name,
        planName: updatedSubscription.plan.name,
        refundAmount: refundAmount,
      },
    });
    // activate trail subscription again if not limit reached
    const trailSubscription = await this.prisma.subscription.findFirst({
      where: {
        userId,
        plan: { type: SubscriptionPlanType.TRIAL },
        endDate: { gt: new Date() },
      },
    });
    if (trailSubscription) {
      await this.prisma.subscription.update({
        where: { id: trailSubscription.id },
        data: { status: SubscriptionStatus.ACTIVE },
      });
    }
    return {
      success: true,
      message: 'Subscription cancelled successfully and your remaining money will be refunded in 3-4 working days.',
    };
  }
}
