-- A choice is stored on its own row when the player picks.
-- Deleting the bracket does not delete the pick. The creation row keeps the 24h cap.

CREATE TABLE IF NOT EXISTS "SongBracketPick" (
  "id" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "bracketId" TEXT NOT NULL,
  "round" INTEGER NOT NULL,
  "indexInRound" INTEGER NOT NULL,
  "winnerSongId" INTEGER NOT NULL,
  "loserSongId" INTEGER NOT NULL,
  "counted" BOOLEAN NOT NULL DEFAULT false,
  "countedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "SongBracketPick_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "SongBracketCreation" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "bracketId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "SongBracketCreation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "SongBracketPick_bracketId_round_indexInRound_key"
  ON "SongBracketPick"("bracketId", "round", "indexInRound");
CREATE INDEX IF NOT EXISTS "SongBracketPick_profileId_countedAt_idx"
  ON "SongBracketPick"("profileId", "countedAt");
CREATE INDEX IF NOT EXISTS "SongBracketPick_winnerSongId_idx" ON "SongBracketPick"("winnerSongId");
CREATE INDEX IF NOT EXISTS "SongBracketPick_loserSongId_idx" ON "SongBracketPick"("loserSongId");

CREATE UNIQUE INDEX IF NOT EXISTS "SongBracketCreation_bracketId_key" ON "SongBracketCreation"("bracketId");
CREATE INDEX IF NOT EXISTS "SongBracketCreation_ownerId_createdAt_idx"
  ON "SongBracketCreation"("ownerId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SongBracketPick_profileId_fkey') THEN
    ALTER TABLE "SongBracketPick"
      ADD CONSTRAINT "SongBracketPick_profileId_fkey"
      FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SongBracketPick_winnerSongId_fkey') THEN
    ALTER TABLE "SongBracketPick"
      ADD CONSTRAINT "SongBracketPick_winnerSongId_fkey"
      FOREIGN KEY ("winnerSongId") REFERENCES "Song"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SongBracketPick_loserSongId_fkey') THEN
    ALTER TABLE "SongBracketPick"
      ADD CONSTRAINT "SongBracketPick_loserSongId_fkey"
      FOREIGN KEY ("loserSongId") REFERENCES "Song"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SongBracketCreation_ownerId_fkey') THEN
    ALTER TABLE "SongBracketCreation"
      ADD CONSTRAINT "SongBracketCreation_ownerId_fkey"
      FOREIGN KEY ("ownerId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

INSERT INTO "SongBracketPick" (
  "id",
  "profileId",
  "bracketId",
  "round",
  "indexInRound",
  "winnerSongId",
  "loserSongId",
  "counted",
  "countedAt",
  "createdAt"
)
SELECT
  gen_random_uuid()::text,
  b."ownerId",
  b."id",
  d."round",
  d."indexInRound",
  d."winnerSongId",
  CASE WHEN d."winnerSongId" = d."songAId" THEN d."songBId" ELSE d."songAId" END,
  b."countsTowardAggregates",
  CASE WHEN b."countsTowardAggregates" THEN b."completedAt" ELSE NULL END,
  COALESCE(b."completedAt", b."updatedAt", b."createdAt")
FROM "SongBracketDuel" d
JOIN "SongBracket" b ON b."id" = d."bracketId"
WHERE b."testBracket" = false
  AND d."bye" = false
  AND d."winnerSongId" IS NOT NULL
  AND d."songBId" IS NOT NULL
ON CONFLICT ("bracketId", "round", "indexInRound") DO NOTHING;

INSERT INTO "SongBracketCreation" ("id", "ownerId", "bracketId", "createdAt")
SELECT gen_random_uuid()::text, "ownerId", "id", "createdAt"
FROM "SongBracket"
WHERE "testBracket" = false
ON CONFLICT ("bracketId") DO NOTHING;

ALTER TABLE "SongBracketPick" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SongBracketCreation" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON "SongBracketPick" FROM anon, authenticated;
REVOKE ALL ON "SongBracketCreation" FROM anon, authenticated;
