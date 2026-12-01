CREATE TABLE "EventPreparation" (
  "id" TEXT NOT NULL,
  "sourceEventId" TEXT NOT NULL,
  "state" TEXT NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "leaseUntil" TIMESTAMP(3),
  "leaseToken" TEXT,
  "lastError" TEXT,
  "draftEventId" TEXT,
  "snapshot" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EventPreparation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "EventPreparation_sourceEventId_fkey" FOREIGN KEY ("sourceEventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "EventPreparation_sourceEventId_key" ON "EventPreparation"("sourceEventId");
CREATE UNIQUE INDEX "EventPreparation_draftEventId_key" ON "EventPreparation"("draftEventId");
CREATE INDEX "EventPreparation_state_nextAttemptAt_idx" ON "EventPreparation"("state", "nextAttemptAt");
