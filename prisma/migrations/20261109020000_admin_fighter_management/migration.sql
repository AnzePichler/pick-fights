ALTER TABLE "Fighter" ADD COLUMN "profileUrl" TEXT;
CREATE TABLE "FighterAdminChange" (
  "id" TEXT NOT NULL,
  "fighterId" TEXT NOT NULL,
  "adminId" TEXT NOT NULL,
  "snapshot" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FighterAdminChange_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "FighterAdminChange_fighterId_createdAt_idx" ON "FighterAdminChange"("fighterId", "createdAt");
