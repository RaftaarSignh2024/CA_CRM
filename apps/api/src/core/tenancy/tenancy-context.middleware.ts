import { Injectable, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { TenancyContextService } from './tenancy-context.service';

@Injectable()
export class TenancyContextMiddleware implements NestMiddleware {
  private static defaultTenantId: string | null = null;
  private static defaultTenantIdPromise: Promise<string | null> | null = null;

  constructor(
    private readonly ctx: TenancyContextService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async use(req: Request, _res: Response, next: (error?: unknown) => void) {
    const reqPath = (req.originalUrl || req.url || req.path || '').split('?')[0];
    if (req.method === 'OPTIONS' || reqPath === '/api/v1/health') {
      return next();
    }

    const headerTenantId = (req.header('x-tenant-id') ?? undefined) as
      | string
      | undefined;

    const tenantId = headerTenantId ?? (await this.getDefaultTenantId());

    this.ctx.run({ tenantId }, () => next());
  }

  private async getDefaultTenantId() {
    if (TenancyContextMiddleware.defaultTenantId)
      return TenancyContextMiddleware.defaultTenantId;

    if (!TenancyContextMiddleware.defaultTenantIdPromise) {
      TenancyContextMiddleware.defaultTenantIdPromise = (async () => {
        const firmSlug = String(this.config.get('FIRM_SLUG') ?? '').trim();
        const tenant = firmSlug
          ? await this.prisma.tenant.findFirst({
              where: { status: 'ACTIVE', slug: firmSlug },
              select: { id: true },
            })
          : await this.prisma.tenant.findFirst({
              where: { status: 'ACTIVE' },
              orderBy: { createdAt: 'asc' },
              select: { id: true },
            });

        const id = tenant?.id ?? null;
        TenancyContextMiddleware.defaultTenantId = id;
        return id;
      })().catch((err) => {
        TenancyContextMiddleware.defaultTenantIdPromise = null;
        throw err;
      });
    }

    return TenancyContextMiddleware.defaultTenantIdPromise;
  }
}
