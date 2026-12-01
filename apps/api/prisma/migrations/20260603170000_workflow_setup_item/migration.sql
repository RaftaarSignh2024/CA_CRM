-- CreateTable
CREATE TABLE "WorkflowSetupItem" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "monthlyDueDate" INTEGER,
    "periodicDueDates" TEXT,
    "createBeforeDays" INTEGER,
    "assignToId" TEXT,
    "estimatedMin" INTEGER,
    "estimatedFees" DECIMAL(14,2),
    "estimatedCost" DECIMAL(14,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "deletedBy" TEXT,
    CONSTRAINT "WorkflowSetupItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WorkflowSetupItem_tenantId_serviceId_key" ON "WorkflowSetupItem"("tenantId", "serviceId");

-- CreateIndex
CREATE INDEX "WorkflowSetupItem_tenantId_departmentId_idx" ON "WorkflowSetupItem"("tenantId", "departmentId");

-- AddForeignKey
ALTER TABLE "WorkflowSetupItem" ADD CONSTRAINT "WorkflowSetupItem_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowSetupItem" ADD CONSTRAINT "WorkflowSetupItem_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowSetupItem" ADD CONSTRAINT "WorkflowSetupItem_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "ServiceCatalogItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowSetupItem" ADD CONSTRAINT "WorkflowSetupItem_assignToId_fkey" FOREIGN KEY ("assignToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

