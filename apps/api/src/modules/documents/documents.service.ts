import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
  ) {}

  async list(clientId?: string) {
    const tenantId = this.requireTenant();
    return this.prisma.clientDocument.findMany({
      where: { 
        tenantId,
        ...(clientId ? { clientId } : {})
      },
      orderBy: { createdAt: 'desc' },
      include: { uploadedBy: { select: { name: true } } }
    });
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }
}
