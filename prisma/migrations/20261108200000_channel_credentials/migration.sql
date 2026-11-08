-- AlterTable
ALTER TABLE "Channel" ADD COLUMN "accountName" TEXT,
ADD COLUMN "accessToken" TEXT,
ADD COLUMN "refreshToken" TEXT,
ADD COLUMN "tokenExpiresAt" TIMESTAMP(3);
