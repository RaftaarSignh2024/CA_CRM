-- enums
DO $$ BEGIN
  CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "LeadStage" AS ENUM ('NEW_LEAD', 'FOLLOWUP', 'CONVERTED', 'FAKE_LEAD', 'NOT_REACHABLE', 'PRICING_ISSUES');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "LeadActivityType" AS ENUM ('TASK', 'MEETING', 'CALL');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- user fields
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "phone" TEXT,
  ADD COLUMN IF NOT EXISTS "designation" TEXT,
  ADD COLUMN IF NOT EXISTS "gender" "Gender",
  ADD COLUMN IF NOT EXISTS "employeeCode" TEXT,
  ADD COLUMN IF NOT EXISTS "joinedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "leftAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "reportingToId" TEXT,
  ADD COLUMN IF NOT EXISTS "workingUnderId" TEXT,
  ADD COLUMN IF NOT EXISTS "canLogin" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "leadHandler" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "onlyAssignedCustomers" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "billingRegisterAssignedOnly" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "defaultLandingPath" TEXT;

DO $$ BEGIN
  ALTER TABLE "User"
    ADD CONSTRAINT "User_reportingToId_fkey"
    FOREIGN KEY ("reportingToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "User"
    ADD CONSTRAINT "User_workingUnderId_fkey"
    FOREIGN KEY ("workingUnderId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE INDEX IF NOT EXISTS "User_tenantId_reportingToId_idx" ON "User"("tenantId", "reportingToId");
CREATE INDEX IF NOT EXISTS "User_tenantId_workingUnderId_idx" ON "User"("tenantId", "workingUnderId");

-- leads
CREATE TABLE IF NOT EXISTS "Lead" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "ownerId" TEXT,
  "name" TEXT NOT NULL,
  "companyName" TEXT,
  "email" TEXT,
  "phone" TEXT,
  "source" TEXT,
  "stage" "LeadStage" NOT NULL DEFAULT 'NEW_LEAD',
  "value" DECIMAL,
  "nextFollowUpAt" TIMESTAMP(3),
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  "deletedBy" TEXT,
  CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

DO $$ BEGIN
  ALTER TABLE "Lead"
    ADD CONSTRAINT "Lead_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "Lead"
    ADD CONSTRAINT "Lead_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE INDEX IF NOT EXISTS "Lead_tenantId_stage_idx" ON "Lead"("tenantId", "stage");
CREATE INDEX IF NOT EXISTS "Lead_tenantId_ownerId_idx" ON "Lead"("tenantId", "ownerId");
CREATE INDEX IF NOT EXISTS "Lead_tenantId_nextFollowUpAt_idx" ON "Lead"("tenantId", "nextFollowUpAt");

CREATE TABLE IF NOT EXISTS "LeadActivity" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "leadId" TEXT NOT NULL,
  "type" "LeadActivityType" NOT NULL,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LeadActivity_pkey" PRIMARY KEY ("id")
);

DO $$ BEGIN
  ALTER TABLE "LeadActivity"
    ADD CONSTRAINT "LeadActivity_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "LeadActivity"
    ADD CONSTRAINT "LeadActivity_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE INDEX IF NOT EXISTS "LeadActivity_tenantId_leadId_type_idx" ON "LeadActivity"("tenantId", "leadId", "type");
CREATE INDEX IF NOT EXISTS "LeadActivity_tenantId_createdAt_idx" ON "LeadActivity"("tenantId", "createdAt");

