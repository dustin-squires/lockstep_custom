-- AlterTable
ALTER TABLE "Run" ADD COLUMN "overlayKey" TEXT;
ALTER TABLE "Run" ADD COLUMN "overlayJson" TEXT NOT NULL DEFAULT '{}';

-- CreateIndex
CREATE UNIQUE INDEX "Run_overlayKey_key" ON "Run"("overlayKey");
