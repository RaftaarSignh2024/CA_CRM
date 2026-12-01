import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { CreateInwardDto } from './dto/create-inward.dto';

@Injectable()
export class InwardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
  ) {}

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }

  async create(dto: CreateInwardDto) {
    const tenantId = this.requireTenant();
    return this.prisma.inward.create({
      data: {
        tenantId,
        companyId: dto.companyId ?? null,
        clientId: dto.clientId ?? null,
        inwardFor: dto.inwardFor,
        inwardType: dto.inwardType,
        referenceTo: dto.referenceTo ?? 'Regular',
        inwardTitle: dto.inwardTitle,
        description: dto.description,
        location: dto.location ?? null,
        through: dto.through,
      },
    });
  }

  async list(page: number, pageSize: number) {
    const tenantId = this.requireTenant();
    const where = { tenantId, deletedAt: null };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.inward.count({ where }),
      this.prisma.inward.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { client: { select: { id: true, legalName: true } } },
      }),
    ]);
    return { total, items };
  }
}
