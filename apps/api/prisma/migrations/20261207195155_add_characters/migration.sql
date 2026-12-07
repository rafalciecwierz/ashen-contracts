-- CreateTable
CREATE TABLE "characters" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "race" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "characters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "character_stats" (
    "characterId" TEXT NOT NULL,
    "strength" INTEGER NOT NULL,
    "constitution" INTEGER NOT NULL,
    "dexterity" INTEGER NOT NULL,

    CONSTRAINT "character_stats_pkey" PRIMARY KEY ("characterId")
);

-- CreateIndex
CREATE UNIQUE INDEX "characters_playerId_key" ON "characters"("playerId");

-- Names are unique regardless of case ("Geralt" and "geralt" are one name).
-- Prisma's schema can't declare an index on an expression, so it lives only
-- here; CharactersService maps its P2002 to CHARACTER_NAME_TAKEN by this name.
CREATE UNIQUE INDEX "characters_name_lower_key" ON "characters"(LOWER("name"));

-- AddForeignKey
ALTER TABLE "characters" ADD CONSTRAINT "characters_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "character_stats" ADD CONSTRAINT "character_stats_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "characters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
