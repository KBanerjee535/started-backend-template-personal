import { HttpStatus, Injectable } from '@nestjs/common';
import Razorpay from 'razorpay';
import appEnv from 'src/env';
import { CreateAppError } from 'src/shared/create-error/create-error';

@Injectable()
export class RazorpayService {
  private readonly razorpay: Razorpay;

  constructor() {
    this.razorpay = new Razorpay({
      key_id: appEnv.RAZORPAY_KEY_ID,
      key_secret: appEnv.RAZORPAY_KEY_SECRET,
    });
  }

  async razorpayOrder({ amount, currency }: { amount: number; currency: string }): Promise<string> {
    try {
      const webhookStatus = await this.getWebhookStatus();
      if (!webhookStatus) {
        throw new CreateAppError({
          message: 'Currently razorpay is not working',
          httpStatus: HttpStatus.NOT_FOUND,
        });
      }

      const payload = {
        amount: amount * 100,
        currency: currency,
        receipt: `receipt_#${Date.now()}`,
      };
      const razorpayOrder = await this.razorpay.orders.create(payload);
      return razorpayOrder.id; // return transaction id
    } catch (error) {
      throw error;
    }
  }

  async initiateRefund({ paymentId, amount }: { paymentId: string; amount: number }) {
    const refunded = await this.razorpay.payments.refund(paymentId, {
      amount,
    });
    return refunded;
  }

  async getWebhookStatus() {
    const allWebhooks = await this.razorpay.webhooks.all();
    let webhookStatus = allWebhooks?.items?.[0]?.active?.toString() === 'true';
    if (!allWebhooks?.items?.length || allWebhooks.items[0].url !== `${appEnv.BACKEND_URL}/webhook/razorpay`) {
      // create a new webhook
      const newWebhook = await this.razorpay.webhooks.create({
        url: `${appEnv.BACKEND_URL}/webhook/razorpay`,
        events: { 'payment.failed': true, 'payment.captured': true },
        secret: appEnv.RAZORPAY_WEBHOOK_SECRET,
      });
      console.log('new webhook created');
      webhookStatus = newWebhook.active?.toString() === 'true';
    } else if (allWebhooks.items[0].active?.toString() !== 'true') {
      // update an existing webhook
      const updatedWebhook = await this.razorpay.webhooks.edit(
        {
          url: `${appEnv.BACKEND_URL}/webhook/razorpay`,
          events: { 'payment.failed': true, 'payment.captured': true },
        },
        allWebhooks.items[0].id,
      );
      console.log('existing webhook updated');
      webhookStatus = updatedWebhook.active?.toString() === 'true';
    }
    console.log({ webhookStatus });
    return webhookStatus;
  }
}
