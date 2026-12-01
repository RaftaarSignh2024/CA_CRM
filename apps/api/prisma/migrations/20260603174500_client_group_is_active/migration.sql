-- AlterTable
ALTER TABLE "ClientGroup"
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "ClientGroup_tenantId_isActive_idx" ON "ClientGroup"("tenantId", "isActive");

