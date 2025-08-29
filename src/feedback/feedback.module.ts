import { Module } from '@nestjs/common';
import { CreateFeedbackService } from './create-feedback/create-feedback.service';
import { FeedbackListService } from './feedback-list/feedback-list.service';

@Module({
  providers: [CreateFeedbackService, FeedbackListService],
})
export class FeedbackModule {}
