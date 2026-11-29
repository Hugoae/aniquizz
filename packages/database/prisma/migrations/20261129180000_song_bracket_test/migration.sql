-- Admin practice brackets. They never enter public rates or the creation caps.

ALTER TABLE "SongBracket" ADD COLUMN IF NOT EXISTS "testBracket" BOOLEAN NOT NULL DEFAULT false;
