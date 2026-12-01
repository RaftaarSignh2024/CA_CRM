-- AlterTable
ALTER TABLE "Client"
ADD COLUMN     "customerCode" TEXT,
ADD COLUMN     "branch" TEXT,
ADD COLUMN     "gstStateCode" TEXT,
ADD COLUMN     "constitution" TEXT,
ADD COLUMN     "address" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "state" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "zipCode" TEXT,
ADD COLUMN     "destinationAddress" TEXT,
ADD COLUMN     "llpin" TEXT,
ADD COLUMN     "din" TEXT,
ADD COLUMN     "secondaryEmail" TEXT,
ADD COLUMN     "additionalContactNo" TEXT,
ADD COLUMN     "accountManagerId" TEXT;

-- CreateIndex
CREATE INDEX "Client_tenantId_customerCode_idx" ON "Client"("tenantId", "customerCode");

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_accountManagerId_fkey" FOREIGN KEY ("accountManagerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

