import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenancyContextService } from '../tenancy/tenancy-context.service';

@Injectable()
export class AuditService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
  ) {}

  async log(input: {
    entityType: string;
    entityId: string;
    action: string;
    metadata?: unknown;
  }) {
    const context = this.ctx.get();
    if (!context.tenantId) return;

    await this.prisma.auditEvent.create({
      data: {
        tenantId: context.tenantId,
        actorId: context.userId,
        entityType: input.entityType,
        entityId: input.entityId,
        action: input.action,
        metadata: input.metadata as never,
      },
    });
  }
}
