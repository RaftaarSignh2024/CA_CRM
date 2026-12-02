import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';

export type JwtAccessPayload = {
  sub: string;
  tenantId: string;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly tenancy: TenancyContextService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKeyProvider: (
        _request: unknown,
        _rawJwtToken: unknown,
        done: (err: Error | null, secret?: string) => void,
      ) => {
        const secret = config.get<string>('JWT_ACCESS_SECRET');
        if (!secret) {
          return done(new Error('JWT_ACCESS_SECRET is not configured'));
        }
        return done(null, secret);
      },
    });
  }

  async validate(payload: JwtAccessPayload): Promise<AuthUser> {
    const user = await this.prisma.user.findFirst({
      where: {
        id: payload.sub,
        tenantId: payload.tenantId,
        deletedAt: null,
        status: 'ACTIVE',
      },
      select: {
        id: true,
        tenantId: true,
        email: true,
        name: true,
        roles: {
          where: { role: { deletedAt: null } },
          select: {
            role: {
              select: {
                name: true,
                permissions: {
                  select: {
                    permission: { select: { key: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) throw new UnauthorizedException('Invalid token');

    const permissions = new Set(user.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.key)));
    const isAdminRole = user.roles.some((r) => /admin/i.test(r.role.name));
    if (isAdminRole) permissions.add('setup.admin');
    if (!permissions.has('setup.admin')) {
      const first = await this.prisma.user.findFirst({
        where: { tenantId: user.tenantId, deletedAt: null },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });
      if (first?.id === user.id) permissions.add('setup.admin');
    }

    this.tenancy.set({ tenantId: user.tenantId, userId: user.id, permissions: Array.from(permissions) });

    return {
      userId: user.id,
      tenantId: user.tenantId,
      email: user.email,
      name: user.name,
      permissions: Array.from(permissions),
    };
  }
}
