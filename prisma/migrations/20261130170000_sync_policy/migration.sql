-- AlterTable
ALTER TABLE "Run" ADD COLUMN "syncPolicyJson" TEXT NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "SyncProposal" ADD COLUMN "dismissed" BOOLEAN NOT NULL DEFAULT false;
