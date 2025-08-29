import { Controller, HttpStatus, Post, Req, Res } from '@nestjs/common';
import { PaymentService } from './payment.service';
import appEnv from 'src/env';
import * as crypto from 'crypto';
import { Request, Response } from 'express';
import { PaymentStatus } from '@prisma/client';
import { MessageGateway } from 'src/message/message-gateway';

@Controller('webhook')
export class PaymentController {
  constructor(
    private readonly paymentService: PaymentService,
    private readonly messageGateway: MessageGateway,
  ) {}

  @Post('razorpay')
  async razorpayWebhook(@Req() req: Request, @Res() res: Response) {
    const webhookSecret = appEnv.RAZORPAY_WEBHOOK_SECRET;
    try {
      console.log('Webhook called');
      const receivedSignature = req.headers['x-razorpay-signature'];
      if (!receivedSignature) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          message: 'Missing signature',
          success: false,
        });
      }
      const body = JSON.stringify(req.body);
      const calculatedSignature = crypto.createHmac('sha256', webhookSecret).update(body).digest('hex');
      if (receivedSignature !== calculatedSignature) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          message: 'Invalid signature',
          success: false,
        });
      }
      const { event, payload } = req.body;
      const { payment } = payload;
      const { id, order_id } = payment.entity;
      console.log({ paymentId: id, transactionId: order_id });
      switch (event) {
        case 'payment.captured': {
          console.log('Payment captured and transaction completed');
          const userId = await this.paymentService.updatePaymentStatus({
            paymentId: id,
            transactionId: order_id,
            status: PaymentStatus.SUCCESS,
          });
          await this.messageGateway.emitPaymentConfirmationEvent(userId, {
            transactionId: order_id,
            status: PaymentStatus.SUCCESS,
          });
          break;
        }
        case 'payment.failed': {
          console.log('Payment failed');
          const userId = await this.paymentService.updatePaymentStatus({
            paymentId: id,
            transactionId: order_id,
            status: PaymentStatus.FAILED,
          });
          await this.messageGateway.emitPaymentConfirmationEvent(userId, {
            transactionId: order_id,
            status: PaymentStatus.FAILED,
          });
          break;
        }
        default:
          console.log('Unhandled event');
          break;
      }
      return res.status(HttpStatus.OK).json({ message: 'Webhook processed successfully', success: true });
    } catch (error) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        message: error.message,
        success: false,
      });
    }
  }
}
