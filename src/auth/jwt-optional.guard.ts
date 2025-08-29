import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { GqlContextType, GqlExecutionContext } from '@nestjs/graphql';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import appEnv from 'src/env';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class JwtOptionalGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private prismaService: PrismaService,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = this.getRequest(context);
    const token = this.extractTokenFromHeader(request);
    if (!token) {
      return true;
    }

    const payload = this.jwtService.verify(token, { secret: appEnv.JSON_TOKEN_SECRET });
    request.jwt = payload;

    const user = await this.prismaService.user.findFirst({
      where: {
        id: payload.userId,
      },
    });
    request.user = user;
    return true;
  }

  private getRequest(context: ExecutionContext): Request {
    if (context.getType() === 'http') {
      return context.switchToHttp().getRequest();
    } else if (context.getType<GqlContextType>() === 'graphql') {
      const ctx = GqlExecutionContext.create(context);
      return ctx.getContext().req;
    } else if (context.getType() === 'ws') {
      return context.switchToWs().getClient().handshake;
    }
    throw new UnauthorizedException('Invalid context type');
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers?.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
