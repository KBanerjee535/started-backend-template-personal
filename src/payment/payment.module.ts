import { Module } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { PaymentController } from './payment.controller';
import { MessageGateway } from 'src/message/message-gateway';
import { MessageModule } from 'src/message/message.module';
import { CancelSubscriptionService } from './cancel-subscription/cancel-subscription.service';
import { RazorpayService } from './razorpay/razorpay.service';
import { PaymentInfoService } from './payment-info/payment-info.service';
import { PurchaseSubscriptionPlanService } from './purchase-subscription/purchase-subscription.service';

@Module({
  imports: [MessageModule],
  controllers: [PaymentController],
  providers: [
    MessageGateway,
    RazorpayService,
    PaymentService,
    CancelSubscriptionService,
    PurchaseSubscriptionPlanService,
    PaymentInfoService,
  ],
})
export class PaymentModule {}
