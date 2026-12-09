-- Admin paneli: isletme basina sifreli API anahtari ve yapay zeka kullanim kaydi.
CREATE TYPE "AiKind" AS ENUM ('DRAFT', 'MEMORY');
CREATE TYPE "KeySource" AS ENUM ('SHARED', 'OWN');

ALTER TABLE "Business" ADD COLUMN "aiKeyEnc" TEXT,
ADD COLUMN "aiKeyLast4" TEXT,
ADD COLUMN "aiKeySetAt" TIMESTAMP(3),
ADD COLUMN "aiKeyCheckedAt" TIMESTAMP(3),
ADD COLUMN "aiKeyOk" BOOLEAN;

CREATE TABLE "AiUsage" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "kind" "AiKind" NOT NULL,
    "model" TEXT NOT NULL,
    "keySource" "KeySource" NOT NULL,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "cacheRead" INTEGER NOT NULL DEFAULT 0,
    "cacheWrite" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AiUsage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AiUsage_businessId_createdAt_idx" ON "AiUsage"("businessId", "createdAt");
CREATE INDEX "AiUsage_createdAt_idx" ON "AiUsage"("createdAt");
ALTER TABLE "AiUsage" ADD CONSTRAINT "AiUsage_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
