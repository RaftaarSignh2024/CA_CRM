-- AlterTable
ALTER TABLE "Client"
ADD COLUMN     "contactNo" TEXT,
ADD COLUMN     "profileEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "portalEnabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ClientContact"
ADD COLUMN     "pan" TEXT;

