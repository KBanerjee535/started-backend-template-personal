import { PrismaService } from 'src/prisma/prisma.service';
import { HttpStatus, Injectable } from '@nestjs/common';
import { PaymentStatus, SubscriptionStatus } from '@prisma/client';
import { CreateAppError } from 'src/shared/create-error/create-error';
import { MailerService } from 'src/mailer/mailer.service';

@Injectable()
export class PaymentService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly mailerService: MailerService,
  ) {}

  async updatePaymentStatus({
    paymentId,
    transactionId,
    status,
  }: {
    paymentId: string;
    transactionId: string;
    status: PaymentStatus;
  }): Promise<string> {
    try {
      return await this.prismaService.$transaction(async (tx) => {
        const recentPayment = await tx.payment.findFirst({
          where: { transactionId, status: PaymentStatus.PENDING },
          orderBy: { createdAt: 'desc' },
          include: { subscription: true },
        });
        if (!recentPayment) {
          throw new CreateAppError({
            message: 'No Pending Payment found',
            httpStatus: HttpStatus.NOT_FOUND,
          });
        }
        await tx.payment.update({
          where: { id: recentPayment.id },
          data: { status, paymentId },
        });
        const currentWorkingPlan = await tx.subscription.findFirst({
          where: {
            userId: recentPayment.subscription.userId,
            status: SubscriptionStatus.ACTIVE,
          },
          orderBy: {
            createdAt: 'desc',
          },
        });
        if (
          currentWorkingPlan &&
          currentWorkingPlan.id !== recentPayment.subscription.id &&
          status === PaymentStatus.SUCCESS
        ) {
          await tx.subscription.updateMany({
            where: {
              userId: recentPayment.subscription.userId,
              status: SubscriptionStatus.ACTIVE,
              id: { not: recentPayment.subscription.id },
            },
            data: {
              status: SubscriptionStatus.EXPIRED,
            },
          });
        }
        const subscription = await tx.subscription.update({
          where: { id: recentPayment.subscription.id },
          data: {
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
            duration: `${(subscription.endDate.getTime() - subscription.startDate.getTime()) / (1000 * 60 * 60 * 24)} days`,
            startDate: subscription.startDate.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
            endDate: subscription.endDate.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
            renewDate: new Date(subscription.endDate.getTime() + 60 * 1000).toLocaleString('en-IN', {
              timeZone: 'Asia/Kolkata',
            }),
          },
        });
        return recentPayment.subscription.userId;
      });
    } catch (error) {
      console.log(error);
      throw error;
    }
  }
}
