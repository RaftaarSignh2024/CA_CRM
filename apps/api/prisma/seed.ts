import { PrismaClient } from '@prisma/client'
import * as argon2 from 'argon2'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting database seed...')

  const firmSlug = process.env.FIRM_SLUG?.trim() || 'demo-ca-firm'
  const tenant = await prisma.tenant.upsert({
    where: { slug: firmSlug },
    update: { status: 'ACTIVE' },
    create: {
      name: 'Demo CA Firm',
      slug: firmSlug,
      status: 'ACTIVE',
    },
  })

  const permissions = [
    { key: 'dashboard.read', description: 'View dashboard and insights' },
    { key: 'workflow.read', description: 'View workflow and work categories' },
    { key: 'clients.read', description: 'View clients' },
    { key: 'clients.write', description: 'Create/update clients' },
    { key: 'tasks.read', description: 'View tasks' },
    { key: 'tasks.write', description: 'Create/update tasks' },
    { key: 'billing.read', description: 'View billing and outstanding' },
    { key: 'billing.write', description: 'Create invoices/receipts and adjustments' },
    { key: 'setup.admin', description: 'Manage master data and RBAC' },
    { key: 'audit.read', description: 'View audit logs' },
  ]

  await prisma.permission.createMany({
    data: permissions,
    skipDuplicates: true,
  })

  const permissionRows = await prisma.permission.findMany({
    where: { key: { in: permissions.map((p) => p.key) } },
  })
  const permIdByKey = new Map(permissionRows.map((p) => [p.key, p.id]))

  const roles = [
    {
      name: 'PartnerAdmin',
      description: 'Partner / tenant admin',
      permissions: permissions.map((p) => p.key),
    },
    {
      name: 'Manager',
      description: 'Manager / team lead',
      permissions: ['dashboard.read', 'workflow.read', 'clients.read', 'clients.write', 'tasks.read', 'tasks.write', 'billing.read', 'audit.read'],
    },
    {
      name: 'Executive',
      description: 'Execution role',
      permissions: ['dashboard.read', 'workflow.read', 'clients.read', 'tasks.read', 'tasks.write'],
    },
    {
      name: 'Billing',
      description: 'Accounts / billing role',
      permissions: ['dashboard.read', 'workflow.read', 'clients.read', 'tasks.read', 'billing.read', 'billing.write', 'audit.read'],
    },
    {
      name: 'Viewer',
      description: 'Read-only',
      permissions: ['dashboard.read', 'workflow.read', 'clients.read', 'tasks.read', 'billing.read', 'audit.read'],
    },
  ] as const

  for (const role of roles) {
    const roleRow = await prisma.role.upsert({
      where: { tenantId_name: { tenantId: tenant.id, name: role.name } },
      update: { description: role.description },
      create: {
        tenantId: tenant.id,
        name: role.name,
        description: role.description,
      },
    })

    await prisma.rolePermission.deleteMany({ where: { roleId: roleRow.id } })
    await prisma.rolePermission.createMany({
      data: role.permissions.map((key) => ({
        roleId: roleRow.id,
        permissionId: permIdByKey.get(key)!,
      })),
    })
  }

  const adminEmail = 'admin@demo.local'
  const passwordHash = await argon2.hash('Admin@123')

  const admin = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: adminEmail } },
    update: {
      name: 'Demo Admin',
      passwordHash,
      status: 'ACTIVE',
      canLogin: true,
      deletedAt: null,
    },
    create: {
      tenantId: tenant.id,
      email: adminEmail,
      name: 'Demo Admin',
      passwordHash,
      status: 'ACTIVE',
      canLogin: true,
    },
  })

  const adminRole = await prisma.role.findUniqueOrThrow({
    where: { tenantId_name: { tenantId: tenant.id, name: 'PartnerAdmin' } },
  })

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: adminRole.id } },
    update: {},
    create: { userId: admin.id, roleId: adminRole.id },
  })

  await prisma.company.upsert({
    where: { tenantId_code: { tenantId: tenant.id, code: 'MAIN' } },
    update: { name: 'Demo Firm Entity' },
    create: { tenantId: tenant.id, code: 'MAIN', name: 'Demo Firm Entity' },
  })

  console.log(`Database seeded successfully (admin user: ${adminEmail})`)
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    await prisma.$disconnect()
    process.exitCode = 1
    throw e
  })
