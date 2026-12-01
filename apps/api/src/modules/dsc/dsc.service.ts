import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { CreateDscDto } from './dto/create-dsc.dto';

@Injectable()
export class DscService {
  constructor(
    private prisma: PrismaService,
    private ctx: TenancyContextService,
  ) {}

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }

  async create(data: CreateDscDto) {
    const tenantId = this.requireTenant();
    const { customerId, issueDate, validTillDate, ...rest } = data;
    try {
      return await this.prisma.dsc.create({
        data: {
          ...rest,
          tenantId,
          clientId: customerId || null,
          issueDate: new Date(issueDate),
          validTillDate: new Date(validTillDate),
        },
      });
    } catch (error: any) {
      throw new BadRequestException(`Failed to create DSC: ${error.message}`);
    }
  }

  async list(query: any) {
    const tenantId = this.requireTenant();
    const { page = 1, pageSize = 50, search = '' } = query;
    const skip = (Number(page) - 1) * Number(pageSize);
    const take = Number(pageSize);

    const where: any = {
      tenantId,
      deletedAt: null,
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { panNo: { contains: search, mode: 'insensitive' } },
        { relatedCompany: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.dsc.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { client: { select: { id: true, legalName: true } } },
      }),
      this.prisma.dsc.count({ where }),
    ]);

    return { items, total };
  }

  async findOne(id: string) {
    const tenantId = this.requireTenant();
    return this.prisma.dsc.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { client: true },
    });
  }

  async update(id: string, data: any) {
    const tenantId = this.requireTenant();
    return this.prisma.dsc.update({
      where: { id, tenantId },
      data,
    });
  }

  async remove(id: string) {
    const tenantId = this.requireTenant();
    return this.prisma.dsc.update({
      where: { id, tenantId },
      data: { deletedAt: new Date() },
    });
  }

  async recordUsage(dscId: string, purpose: string) {
    const tenantId = this.requireTenant();
    const userId = this.ctx.get().userId;
    return this.prisma.dscUsage.create({
      data: {
        tenantId,
        dscId,
        purpose,
        usedById: userId,
      },
    });
  }
}
