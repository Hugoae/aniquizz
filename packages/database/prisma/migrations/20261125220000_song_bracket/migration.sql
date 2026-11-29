-- Personal song brackets (v26.10). Server-only. No SongHistory, XP, or medal writes.

DO $$
BEGIN
  CREATE TYPE "BracketStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'ABANDONED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "SongBracket" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "status" "BracketStatus" NOT NULL DEFAULT 'IN_PROGRESS',
  "revision" INTEGER NOT NULL DEFAULT 0,
  "frameSize" INTEGER NOT NULL,
  "byeCount" INTEGER NOT NULL,
  "filters" JSONB NOT NULL,
  "variety" BOOLEAN NOT NULL DEFAULT false,
  "varietyPartial" BOOLEAN NOT NULL DEFAULT false,
  "seed" TEXT NOT NULL,
  "countsTowardAggregates" BOOLEAN NOT NULL DEFAULT false,
  "shareId" TEXT,
  "championSongId" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "completedAt" TIMESTAMP(3),
  "abandonedAt" TIMESTAMP(3),

  CONSTRAINT "SongBracket_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "SongBracketSlot" (
  "id" TEXT NOT NULL,
  "bracketId" TEXT NOT NULL,
  "slotIndex" INTEGER NOT NULL,
  "songId" INTEGER NOT NULL,
  "bye" BOOLEAN NOT NULL DEFAULT false,
  "replacedFromSongId" INTEGER,

  CONSTRAINT "SongBracketSlot_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "SongBracketReserve" (
  "id" TEXT NOT NULL,
  "bracketId" TEXT NOT NULL,
  "songId" INTEGER NOT NULL,
  "consumed" BOOLEAN NOT NULL DEFAULT false,

  CONSTRAINT "SongBracketReserve_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "SongBracketDuel" (
  "id" TEXT NOT NULL,
  "bracketId" TEXT NOT NULL,
  "round" INTEGER NOT NULL,
  "indexInRound" INTEGER NOT NULL,
  "songAId" INTEGER NOT NULL,
  "songBId" INTEGER,
  "winnerSongId" INTEGER,
  "bye" BOOLEAN NOT NULL DEFAULT false,

  CONSTRAINT "SongBracketDuel_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "SongBracket_shareId_key" ON "SongBracket"("shareId");
CREATE INDEX IF NOT EXISTS "SongBracket_ownerId_status_idx" ON "SongBracket"("ownerId", "status");
CREATE INDEX IF NOT EXISTS "SongBracket_ownerId_createdAt_idx" ON "SongBracket"("ownerId", "createdAt");
CREATE INDEX IF NOT EXISTS "SongBracket_championSongId_idx" ON "SongBracket"("championSongId");

CREATE UNIQUE INDEX IF NOT EXISTS "SongBracketSlot_bracketId_slotIndex_key" ON "SongBracketSlot"("bracketId", "slotIndex");
CREATE INDEX IF NOT EXISTS "SongBracketSlot_bracketId_idx" ON "SongBracketSlot"("bracketId");
CREATE INDEX IF NOT EXISTS "SongBracketSlot_songId_idx" ON "SongBracketSlot"("songId");

CREATE UNIQUE INDEX IF NOT EXISTS "SongBracketReserve_bracketId_songId_key" ON "SongBracketReserve"("bracketId", "songId");
CREATE INDEX IF NOT EXISTS "SongBracketReserve_bracketId_idx" ON "SongBracketReserve"("bracketId");

CREATE UNIQUE INDEX IF NOT EXISTS "SongBracketDuel_bracketId_round_indexInRound_key" ON "SongBracketDuel"("bracketId", "round", "indexInRound");
CREATE INDEX IF NOT EXISTS "SongBracketDuel_bracketId_idx" ON "SongBracketDuel"("bracketId");
CREATE INDEX IF NOT EXISTS "SongBracketDuel_songAId_idx" ON "SongBracketDuel"("songAId");
CREATE INDEX IF NOT EXISTS "SongBracketDuel_songBId_idx" ON "SongBracketDuel"("songBId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SongBracket_ownerId_fkey') THEN
    ALTER TABLE "SongBracket"
      ADD CONSTRAINT "SongBracket_ownerId_fkey"
      FOREIGN KEY ("ownerId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SongBracket_championSongId_fkey') THEN
    ALTER TABLE "SongBracket"
      ADD CONSTRAINT "SongBracket_championSongId_fkey"
      FOREIGN KEY ("championSongId") REFERENCES "Song"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SongBracketSlot_bracketId_fkey') THEN
    ALTER TABLE "SongBracketSlot"
      ADD CONSTRAINT "SongBracketSlot_bracketId_fkey"
      FOREIGN KEY ("bracketId") REFERENCES "SongBracket"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SongBracketSlot_songId_fkey') THEN
    ALTER TABLE "SongBracketSlot"
      ADD CONSTRAINT "SongBracketSlot_songId_fkey"
      FOREIGN KEY ("songId") REFERENCES "Song"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SongBracketReserve_bracketId_fkey') THEN
    ALTER TABLE "SongBracketReserve"
      ADD CONSTRAINT "SongBracketReserve_bracketId_fkey"
      FOREIGN KEY ("bracketId") REFERENCES "SongBracket"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SongBracketReserve_songId_fkey') THEN
    ALTER TABLE "SongBracketReserve"
      ADD CONSTRAINT "SongBracketReserve_songId_fkey"
      FOREIGN KEY ("songId") REFERENCES "Song"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SongBracketDuel_bracketId_fkey') THEN
    ALTER TABLE "SongBracketDuel"
      ADD CONSTRAINT "SongBracketDuel_bracketId_fkey"
      FOREIGN KEY ("bracketId") REFERENCES "SongBracket"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SongBracketDuel_songAId_fkey') THEN
    ALTER TABLE "SongBracketDuel"
      ADD CONSTRAINT "SongBracketDuel_songAId_fkey"
      FOREIGN KEY ("songAId") REFERENCES "Song"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SongBracketDuel_songBId_fkey') THEN
    ALTER TABLE "SongBracketDuel"
      ADD CONSTRAINT "SongBracketDuel_songBId_fkey"
      FOREIGN KEY ("songBId") REFERENCES "Song"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

ALTER TABLE "SongBracket" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SongBracketSlot" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SongBracketReserve" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SongBracketDuel" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON "SongBracket" FROM anon, authenticated;
REVOKE ALL ON "SongBracketSlot" FROM anon, authenticated;
REVOKE ALL ON "SongBracketReserve" FROM anon, authenticated;
REVOKE ALL ON "SongBracketDuel" FROM anon, authenticated;
