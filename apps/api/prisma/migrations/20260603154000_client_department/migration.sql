-- AlterTable
ALTER TABLE "Client"
ADD COLUMN     "departmentId" TEXT;

-- CreateIndex
CREATE INDEX "Client_tenantId_departmentId_idx" ON "Client"("tenantId", "departmentId");

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

