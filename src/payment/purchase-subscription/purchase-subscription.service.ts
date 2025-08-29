import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import { RazorpayService } from '../razorpay/razorpay.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { PurchasePlanInput } from './purchase-plan-input.dto';
import { Request } from 'express';
import { PaymentGateway, PaymentStatus, SubscriptionStatus } from '@prisma/client';
import { CreateAppError } from 'src/shared/create-error/create-error';
import { HttpStatus, UseGuards } from '@nestjs/common';
import { PurchasePlanResponse } from './purchase-plan-response.dto';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { MailerService } from 'src/mailer/mailer.service';

@UseGuards(JwtAuthGuard)
@Resolver()
export class PurchaseSubscriptionPlanService {
  constructor(
    private readonly razorpayService: RazorpayService,
    private readonly prismaService: PrismaService,
    private readonly mailerService: MailerService,
  ) {}

  @Mutation(() => PurchasePlanResponse)
  async purchaseSubscriptionPlan(
    @Args('purchasePlanInput') input: PurchasePlanInput,
    @Context('req') req: Request,
  ): Promise<PurchasePlanResponse> {
    const userId = req.user?.id;
    if (!userId) {
      throw new CreateAppError({
        httpStatus: HttpStatus.FORBIDDEN,
        message: 'Forbidden Resources',
      });
    }
    const { amount, duration, paymentGateway, planId, currency } = input;
    if (!amount || !duration || !paymentGateway || !currency) {
      const currentActiveSubscription = await this.prismaService.subscription.findFirst({
        where: {
          userId,
          status: SubscriptionStatus.ACTIVE,
          endDate: { gte: new Date() },
        },
      });
      if (!currentActiveSubscription) {
        throw new CreateAppError({
          httpStatus: HttpStatus.BAD_REQUEST,
          message: 'Please select a plan to purchase',
        });
      }
      const subscription = await this.prismaService.subscription.update({
        where: {
          id: currentActiveSubscription.id,
        },
        data: {
          planId: planId,
          startDate: new Date(),
          endDate: new Date(Date.now() + duration * 24 * 60 * 60 * 1000),
          status: SubscriptionStatus.ACTIVE,
        },
        include: { user: true, plan: true },
      });
      await this.mailerService.sendMail({
        to: subscription.user.email,
        subject: `Congrats ${subscription.user.name}! Subscription Activated`,
        templateName: 'subscription-purchase',
        context: {
          planName: subscription.plan.name,
          duration: `${duration} days`,
          startDate: subscription.startDate.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
          endDate: subscription.endDate.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
          renewDate: new Date(subscription.endDate.getTime() + 60 * 1000).toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
          }),
        },
      });
      return {
        message: 'Subscription plan updated',
      };
    } else if (paymentGateway === PaymentGateway.RAZORPAY) {
      const transactionId = await this.razorpayService.razorpayOrder({
        amount: amount,
        currency: currency,
      });
      const subscription = await this.prismaService.$transaction(async (tx) => {
        const subscription = await tx.subscription.create({
          data: {
            userId,
            planId,
            status: SubscriptionStatus.CREATED,
            startDate: new Date(),
            endDate: new Date(Date.now() + duration * 24 * 60 * 60 * 1000),
          },
          include: { user: true, plan: true },
        });
        await tx.payment.create({
          data: {
            subscriptionId: subscription.id,
            status: PaymentStatus.PENDING,
            amount: amount,
            currency: input.currency,
            gateway: PaymentGateway.RAZORPAY,
            transactionId,
          },
        });
        return subscription;
      });
      return {
        message: 'Razorpay order created',
        transactionId,
        amount: amount * 100,
        currency: currency,
        prefill: {
          name: subscription.user.name ?? 'user',
          contact: '+918383838383', // we don't have user's phone
        },
      };
    } else {
      throw new CreateAppError({
        message: 'Payment gateway not supported',
        httpStatus: HttpStatus.BAD_REQUEST,
      });
    }
  }
}
