-- AlterTable
ALTER TABLE "User" ADD COLUMN     "address" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "country" TEXT DEFAULT 'FR',
ADD COLUMN     "dateOfBirth" TIMESTAMP(3),
ADD COLUMN     "kycSubmittedAt" TIMESTAMP(3),
ADD COLUMN     "postalCode" TEXT;
