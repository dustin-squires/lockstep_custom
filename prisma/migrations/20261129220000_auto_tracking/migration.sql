-- AlterTable
ALTER TABLE "Encounter" ADD COLUMN "gameKey" TEXT;

-- CreateTable
CREATE TABLE "SyncSource" (
    "runId" INTEGER NOT NULL,
    "player" TEXT NOT NULL,
    "host" TEXT NOT NULL,
    "port" INTEGER NOT NULL DEFAULT 55355,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "gameCode" TEXT,
    "lastSeenAt" DATETIME,
    "lastError" TEXT,
    "stateJson" TEXT NOT NULL DEFAULT '{}',

    PRIMARY KEY ("runId", "player"),
    CONSTRAINT "SyncSource_runId_fkey" FOREIGN KEY ("runId") REFERENCES "Run" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SyncProposal" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "runId" INTEGER NOT NULL,
    "player" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "gameKey" TEXT NOT NULL,
    "payloadJson" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SyncProposal_runId_fkey" FOREIGN KEY ("runId") REFERENCES "Run" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "SyncProposal_runId_kind_gameKey_key" ON "SyncProposal"("runId", "kind", "gameKey");

-- CreateIndex
CREATE INDEX "Encounter_runId_gameKey_idx" ON "Encounter"("runId", "gameKey");

