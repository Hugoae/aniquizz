-- Drop the unused public-share id and the unused variety flag.
-- Replacement and a widened reserve are no longer part of play.

ALTER TABLE "SongBracket" DROP COLUMN IF EXISTS "varietyPartial";
ALTER TABLE "SongBracket" DROP COLUMN IF EXISTS "shareId";
