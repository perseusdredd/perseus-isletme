-- Kisi hafizasi: kisiler ve kisi notlari.
CREATE TYPE "NoteKind" AS ENUM ('STYLE', 'LIKE', 'DISLIKE', 'CAUTION');
CREATE TYPE "NoteOrigin" AS ENUM ('AI', 'USER');

CREATE TABLE "Contact" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "channelType" "ChannelType" NOT NULL,
    "contactKey" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "learnedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Contact_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ContactNote" (
    "id" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "kind" "NoteKind" NOT NULL,
    "label" TEXT,
    "text" TEXT NOT NULL,
    "origin" "NoteOrigin" NOT NULL DEFAULT 'AI',
    "messageId" TEXT,
    "evidence" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ContactNote_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Conversation" ADD COLUMN "contactId" TEXT;

CREATE UNIQUE INDEX "Contact_businessId_channelType_contactKey_key" ON "Contact"("businessId", "channelType", "contactKey");
CREATE INDEX "Contact_businessId_updatedAt_idx" ON "Contact"("businessId", "updatedAt");
CREATE INDEX "ContactNote_contactId_createdAt_idx" ON "ContactNote"("contactId", "createdAt");

ALTER TABLE "Contact" ADD CONSTRAINT "Contact_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContactNote" ADD CONSTRAINT "ContactNote_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- Mevcut konusmalar kisilere uygulama tarafinda baglanir (lib/contacts.ts: linkOrphanConversations).
