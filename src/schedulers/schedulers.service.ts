import { HttpStatus, Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SubscriptionStatus } from '@prisma/client';
import { MailerService } from 'src/mailer/mailer.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAppError } from 'src/shared/create-error/create-error';
import appEnv from 'src/env';

@Injectable()
export class SchedulersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailerService: MailerService,
  ) {}
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async checkForExpiringSubscription() {
    try {
      // check for expired subscription and update status to expired
      console.log('Cron run');
      await this.prisma.subscription.updateMany({
        where: {
          endDate: {
            lte: new Date(),
          },
          status: SubscriptionStatus.ACTIVE,
        },
        data: {
          status: SubscriptionStatus.EXPIRED,
        },
      });
      const subscriptions = await this.prisma.subscription.findMany({
        where: {
          status: SubscriptionStatus.ACTIVE,
          endDate: {
            lte: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // date of next 2 days
          },
        },
        include: { user: true },
      });
      for (const subscription of subscriptions) {
        const minutesLeft = Math.ceil((subscription.endDate.getTime() - Date.now()) / (1000 * 60));
        // send email to user
        if (minutesLeft) {
          const hrs = Math.floor(minutesLeft / 60);
          await this.mailerService.sendMail({
            to: subscription.user.email,
            subject: 'Your subscription is about to expire',
            templateName: 'subscription-expiration',
            context: {
              name: subscription.user.name,
              timeLeft: hrs ? `${hrs}:${minutesLeft % 60} hours` : `${minutesLeft} minutes`,
              renewLink: appEnv.SUBSCRIPTION_RENEWAL_URL,
            },
          });
        }
      }
    } catch (error) {
      throw new CreateAppError({
        message: 'Unable to check for expiring subscriptions',
        httpStatus: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    }
  }
}
