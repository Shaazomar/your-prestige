-- The website's Conversation model used to resolve to the table "Conversation",
-- but in the shared database that name belongs to the ERP's messaging threads
-- (columns: name, type, dealer_id, last_message_at, ...). Every read of the
-- admin Conversations screen failed with 42703 "column deletedAt does not
-- exist", and assistant transcripts could not be stored.
--
-- The model now maps to its own table. Purely additive: creates one new table
-- and its indexes. Touches no existing table, column or row. IF NOT EXISTS
-- keeps it a no-op where it has already been applied.

-- CreateTable
CREATE TABLE IF NOT EXISTS "WebsiteChatConversation" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "messages" JSONB NOT NULL,
    "leadExtracted" BOOLEAN NOT NULL DEFAULT false,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "leadId" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WebsiteChatConversation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "WebsiteChatConversation_leadId_key" ON "WebsiteChatConversation"("leadId");
CREATE INDEX IF NOT EXISTS "WebsiteChatConversation_sessionId_idx" ON "WebsiteChatConversation"("sessionId");
CREATE INDEX IF NOT EXISTS "WebsiteChatConversation_deletedAt_idx" ON "WebsiteChatConversation"("deletedAt");
