-- Drop the three-brackets-per-UTC-day aggregate cap.
-- Finished non-test brackets that were stored outside that cap now count.
-- Abandoned and test brackets stay out of the rate.

UPDATE "SongBracketPick" AS pick
SET
  "counted" = true,
  "countedAt" = COALESCE(pick."countedAt", CURRENT_TIMESTAMP)
FROM "SongBracket" AS bracket
WHERE pick."bracketId" = bracket.id
  AND bracket."testBracket" = false
  AND bracket.status = 'COMPLETED'
  AND pick."counted" = false;

UPDATE "SongBracket" AS bracket
SET "countsTowardAggregates" = true
WHERE bracket."testBracket" = false
  AND bracket.status = 'COMPLETED'
  AND bracket."countsTowardAggregates" = false
  AND EXISTS (
    SELECT 1
    FROM "SongBracketPick" AS pick
    WHERE pick."bracketId" = bracket.id
      AND pick."counted" = true
  );
