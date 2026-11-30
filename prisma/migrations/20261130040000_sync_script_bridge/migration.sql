-- AlterTable
ALTER TABLE "SyncSource" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'retroarch';
ALTER TABLE "SyncSource" ADD COLUMN "pairCode" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "SyncSource_pairCode_key" ON "SyncSource"("pairCode");
