ALTER TABLE "User"
ADD COLUMN "nickname" TEXT,
ADD COLUMN "friendCode" TEXT,
ADD COLUMN "scoreBalanceAdjustment" INTEGER NOT NULL DEFAULT 0;

UPDATE "User"
SET "friendCode" = 'NQ-' || UPPER(SUBSTRING(MD5("id") FROM 1 FOR 10))
WHERE "friendCode" IS NULL;

ALTER TABLE "User"
ALTER COLUMN "friendCode" SET NOT NULL;

ALTER TABLE "UserProfile"
ADD COLUMN "dietSwitchCount" INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX "User_nickname_key" ON "User"("nickname");
CREATE UNIQUE INDEX "User_friendCode_key" ON "User"("friendCode");
