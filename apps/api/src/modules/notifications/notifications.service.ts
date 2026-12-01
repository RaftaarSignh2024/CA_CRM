import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { NotificationsGateway } from './notifications.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
    private readonly gateway: NotificationsGateway,
  ) {}

  async notifyUser(input: {
    userId: string;
    type: string;
    title: string;
    body?: string;
    data?: unknown;
  }) {
    const context = this.ctx.get();
    if (!context.tenantId) return;

    const row = await this.prisma.notification.create({
      data: {
        tenantId: context.tenantId,
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        data: input.data as never,
      },
    });

    this.gateway.pushToUser(row.tenantId, row.userId, {
      id: row.id,
      type: row.type,
      title: row.title,
      body: row.body,
      data: row.data,
      createdAt: row.createdAt,
    });
  }
}
