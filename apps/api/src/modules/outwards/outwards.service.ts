import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { CreateOutwardDto } from './dto/create-outward.dto';

@Injectable()
export class OutwardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
  ) {}

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }

  async create(dto: CreateOutwardDto) {
    const tenantId = this.requireTenant();
    return this.prisma.outward.create({
      data: {
        tenantId,
        clientId: dto.clientId ?? null,
        companyId: dto.companyId ?? null,
        outwardRef: dto.outwardRef ?? 'Non-Inward Entry',
        outwardTitle: dto.outwardTitle,
        aboutOutward: dto.aboutOutward,
        outwardThrough: dto.outwardThrough ?? null,
        outwardDate: new Date(dto.outwardDate),
      },
    });
  }

  async list(page: number, pageSize: number) {
    const tenantId = this.requireTenant();
    const where = { tenantId, deletedAt: null };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.outward.count({ where }),
      this.prisma.outward.findMany({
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
