import { AppSettingsModule } from './app-settings/app-settings.module';
import { MessageModule } from './message/message.module';
import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { SentryModule } from '@sentry/nestjs/setup';

import { RoleModule } from './roles/role.module';
import { PostModule } from './post/post.module';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { WorkspaceModule } from './workspace/workspace.module';
import { MediaModule } from './media/media.module';
import { ThrottleTestModule } from './throttle-test/throttle-test.module';
import { ThrottlerModule, ThrottlerModuleOptions } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { GqlThrottlerGuard } from './auth/throttler.guard';
import { AwsModule } from './aws/aws.module';
import appEnv from './env';
import { QueModule } from './que/que.module';
// import { GrpcModule } from './grpc/grpc.module';
// import { RabitMqModule } from './rabitMq/rabitmq.module';
import { SubscriptionModule } from './subscription/subscription.module';
import { PaymentModule } from './payment/payment.module';
import { SchedulersModule } from './schedulers/schedulers.module';
import { FeedbackModule } from './feedback/feedback.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    SentryModule.forRoot(),
    PrismaModule,
    ThrottlerModule.forRootAsync({
      useFactory: (): ThrottlerModuleOptions => [
        {
          ttl: appEnv.THROTTLE_TTL,
          limit: appEnv.THROTTLE_LIMIT,
        },
      ],
    }),
    AppSettingsModule,
    AuthModule,
    MessageModule,
    QueModule,
    // GrpcModule,
    // RabitMqModule,
    ThrottleTestModule,
    WorkspaceModule,
    RoleModule,
    PostModule,
    UserModule,
    MediaModule,
    SubscriptionModule,
    PaymentModule,
    SchedulersModule,
    FeedbackModule,
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      introspection: appEnv.INTROSPECTION,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      playground: false,
      csrfPrevention: false,
      plugins: [ApolloServerPluginLandingPageLocalDefault()],
    }),
    AwsModule,

    // Always place to bottom
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'public'),
    }),
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: GqlThrottlerGuard,
    },
  ],
})
export class AppModule {}
