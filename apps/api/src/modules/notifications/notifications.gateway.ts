import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../../core/prisma/prisma.service';

type WsAuthPayload = { sub: string; tenantId: string };

@Injectable()
@WebSocketGateway({
  namespace: '/ws',
  cors: {
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:4200',
    credentials: true,
  },
})
export class NotificationsGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async handleConnection(client: Socket) {
    const token = this.extractToken(client);
    if (!token) return client.disconnect(true);

    let payload: WsAuthPayload;
    try {
      const secret = this.config.get<string>('JWT_ACCESS_SECRET');
      if (!secret) return client.disconnect(true);
      payload = (await this.jwt.verifyAsync(token, {
        secret,
      })) as WsAuthPayload;
    } catch {
      return client.disconnect(true);
    }

    const user = await this.prisma.user.findFirst({
      where: {
        id: payload.sub,
        tenantId: payload.tenantId,
        deletedAt: null,
        status: 'ACTIVE',
      },
      select: { id: true, tenantId: true },
    });
    if (!user) return client.disconnect(true);

    const room = this.userRoom(user.tenantId, user.id);
    client.join(room);
  }

  pushToUser(tenantId: string, userId: string, payload: unknown) {
    this.server
      .to(this.userRoom(tenantId, userId))
      .emit('notification', payload);
  }

  private userRoom(tenantId: string, userId: string) {
    return `tenant:${tenantId}:user:${userId}`;
  }

  private extractToken(client: Socket): string | undefined {
    const auth = client.handshake.auth as { token?: unknown } | undefined;
    if (typeof auth?.token === 'string' && auth.token.length > 0)
      return auth.token;

    const q = client.handshake.query as Record<string, unknown>;
    if (typeof q.token === 'string' && q.token.length > 0) return q.token;

    const header = client.handshake.headers.authorization;
    if (typeof header === 'string' && header.startsWith('Bearer '))
      return header.slice('Bearer '.length);

    return undefined;
  }
}
