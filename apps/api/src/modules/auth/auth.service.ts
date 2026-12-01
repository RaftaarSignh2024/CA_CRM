import { Injectable, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import * as argon2 from 'argon2'
import { randomBytes, randomUUID } from 'node:crypto'
import { PrismaService } from '../../core/prisma/prisma.service'

function secondsFromConfig(value: string | undefined, fallback: number) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
  ) {}

  async login(input: { email: string; password: string }) {
    const firmSlug = this.config.get<string>('FIRM_SLUG')
    const tenant = await this.prisma.tenant.findFirst({
      where: firmSlug ? { slug: firmSlug, status: 'ACTIVE' } : { status: 'ACTIVE' },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    })
    if (!tenant) throw new UnauthorizedException('Firm not configured')

    const user = await this.prisma.user.findFirst({
      where: {
        tenantId: tenant.id,
        email: input.email,
        deletedAt: null,
        status: 'ACTIVE',
        canLogin: true,
      },
      select: {
        id: true,
        tenantId: true,
        email: true,
        name: true,
        defaultLandingPath: true,
        passwordHash: true,
        roles: {
          where: { role: { deletedAt: null } },
          select: {
            role: {
              select: {
                name: true,
                permissions: {
                  select: { permission: { select: { key: true } } },
                },
              },
            },
          },
        },
      },
    })
    if (!user) throw new UnauthorizedException('Invalid credentials')

    const ok = await argon2.verify(user.passwordHash, input.password)
    if (!ok) throw new UnauthorizedException('Invalid credentials')

    const permissions = new Set(user.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.key)))
    const isAdminRole = user.roles.some((r) => /admin/i.test(r.role.name))
    if (isAdminRole) permissions.add('setup.admin')
    if (!permissions.has('setup.admin')) {
      const owner = await this.isTenantOwner(user.tenantId, user.id)
      if (owner) permissions.add('setup.admin')
    }

    const accessTtl = secondsFromConfig(
      this.config.get<string>('JWT_ACCESS_TTL_SECONDS'),
      900,
    )
    const refreshTtl = secondsFromConfig(
      this.config.get<string>('JWT_REFRESH_TTL_SECONDS'),
      30 * 24 * 60 * 60,
    )

    const accessToken = await this.signAccessToken(
      { userId: user.id, tenantId: user.tenantId },
      accessTtl,
    )

    const sessionId = randomUUID()
    const secretPart = randomBytes(32).toString('base64url')
    const refreshToken = `${sessionId}.${secretPart}`
    const refreshTokenHash = await argon2.hash(refreshToken)

    await this.prisma.session.create({
      data: {
        id: sessionId,
        tenantId: user.tenantId,
        userId: user.id,
        refreshTokenHash,
        expiresAt: new Date(Date.now() + refreshTtl * 1000),
      },
    })

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })

    return {
      accessToken,
      refreshToken,
      user: {
        userId: user.id,
        tenantId: user.tenantId,
        email: user.email,
        name: user.name,
        defaultLandingPath: user.defaultLandingPath,
        permissions: Array.from(permissions),
      },
    }
  }

  async refresh(refreshToken: string) {
    const [sessionId] = refreshToken.split('.')
    if (!sessionId) throw new UnauthorizedException('Invalid refresh token')

    const session = await this.prisma.session.findFirst({
      where: { id: sessionId, revokedAt: null },
      select: {
        id: true,
        tenantId: true,
        userId: true,
        refreshTokenHash: true,
        expiresAt: true,
        user: {
          select: {
            id: true,
            tenantId: true,
            email: true,
            name: true,
            defaultLandingPath: true,
            canLogin: true,
            status: true,
            deletedAt: true,
            roles: {
              where: { role: { deletedAt: null } },
              select: {
                role: {
                  select: {
                    name: true,
                    permissions: {
                      select: { permission: { select: { key: true } } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })
    if (!session) throw new UnauthorizedException('Invalid refresh token')
    if (session.expiresAt.getTime() <= Date.now())
      throw new UnauthorizedException('Refresh token expired')

    const ok = await argon2.verify(session.refreshTokenHash, refreshToken)
    if (!ok) throw new UnauthorizedException('Invalid refresh token')

    if (session.user.deletedAt || session.user.status !== 'ACTIVE' || !session.user.canLogin)
      throw new UnauthorizedException('User disabled')

    const permissions = new Set(session.user.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.key)))
    const isAdminRole = session.user.roles.some((r) => /admin/i.test(r.role.name))
    if (isAdminRole) permissions.add('setup.admin')
    if (!permissions.has('setup.admin')) {
      const owner = await this.isTenantOwner(session.user.tenantId, session.user.id)
      if (owner) permissions.add('setup.admin')
    }

    const accessTtl = secondsFromConfig(
      this.config.get<string>('JWT_ACCESS_TTL_SECONDS'),
      900,
    )
    const accessToken = await this.signAccessToken(
      { userId: session.user.id, tenantId: session.user.tenantId },
      accessTtl,
    )

    const refreshTtl = secondsFromConfig(
      this.config.get<string>('JWT_REFRESH_TTL_SECONDS'),
      30 * 24 * 60 * 60,
    );
    const secretPart = randomBytes(32).toString('base64url')
    const nextRefreshToken = `${session.id}.${secretPart}`
    const nextHash = await argon2.hash(nextRefreshToken)

    await this.prisma.session.update({
      where: { id: session.id },
      data: {
        refreshTokenHash: nextHash,
        expiresAt: new Date(Date.now() + refreshTtl * 1000),
      },
    })

    return {
      accessToken,
      refreshToken: nextRefreshToken,
      user: {
        userId: session.user.id,
        tenantId: session.user.tenantId,
        email: session.user.email,
        name: session.user.name,
        defaultLandingPath: session.user.defaultLandingPath,
        permissions: Array.from(permissions),
      },
    }
  }

  async logout(refreshToken: string) {
    const [sessionId] = refreshToken.split('.')
    if (!sessionId) return

    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  }

  private async signAccessToken(
    input: { userId: string; tenantId: string },
    ttlSeconds: number,
  ) {
    return this.jwt.signAsync(
      { tenantId: input.tenantId, sub: input.userId },
      { expiresIn: ttlSeconds },
    )
  }

  private async isTenantOwner(tenantId: string, userId: string) {
    const first = await this.prisma.user.findFirst({
      where: { tenantId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    })
    return first?.id === userId
  }
}
