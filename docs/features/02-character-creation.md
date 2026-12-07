# Feature: Character creation (v0.1)

**Status:** in progress

## Goal

The player's first scene: the awakening. A new player is sent to `/awakening`, a short story in which they pick a race, choose a name and make a few decisions that shape the character's starting stats. At the end the character is created in one request and the player enters the game.

This spec covers the API contract and the rules. The story itself (scenes, wording, how the decisions hand out stat points) is settled while building the web slice; the API only needs to know how many points there are to hand out.

## Business rules

- **One character per player.** It is created once, right after the first login, before the player can do anything else in the game. The web app checks for a character on every `/play` page and sends a player without one to `/awakening`; `/awakening` sends a player who already has one to `/play`.
- **Permanent in v0.1:** name, race and starting stats can't be changed after creation (no respec, no rename, no `PATCH` endpoint). A scope decision: it may change later, and an ADR is written if it does.
- **Race:** exactly one of `RACE_KEYS` (`human`, `elf`, `dwarf`). In v0.1 a race has no mechanical effect; it is flavor, and what each race does in play is a later task ("Race attributes", `docs/ROADMAP.md` v0.3).
- **Stats:** `strength`, `constitution`, `dexterity` (`STAT_KEYS`). Every stat starts at a base of **1**. The player distributes exactly `STARTING_STAT_POINTS` (**3**) extra points; each stat gets 0 or more of them. The server adds the base (`calculateStartingStats`); the client sends only the points, never the final values (`CLAUDE.md`: values are computed on the server). What each stat will do is in `docs/GAME_DESIGN.md` "Character progression".
- **Name:**
  - trimmed, then 3–20 characters;
  - letters only (any script, `\p{L}`), with a single space, apostrophe or hyphen allowed **between** letters: `^\p{L}+(?:[ '-]\p{L}+)*$` ("Zbyszko", "Ölrun", "Mal'ak", "Anne-Marie" pass; "R2D2", " ", "Bob--Bob" don't);
  - **unique, case-insensitively** ("Geralt" and "geralt" are the same name), enforced by a unique index on `lower(name)`;
  - React escapes it on display and the web app never renders it as HTML; the letters-only rule is a second layer, not the XSS defence.
- **Game rules live in code, not in the database** (`docs/DECISIONS.md` #026): `RACE_KEYS`, `STAT_KEYS` and `STARTING_STAT_POINTS` are constants in `packages/shared`, used by the API's validation and by the web app (translations keyed by race and stat). The character row stores the race key as a plain string. Names and descriptions of races and stats live in the web app's messages, not in the API.

## Data

```
Character (table "characters")
  id: uuid
  playerId: uuid, unique (FK → Player, one character per player)
  name: string, unique index on lower(name)
  race: string (one of RACE_KEYS, checked by the API)
  createdAt: timestamp

CharacterStats (table "character_stats"), 1:1 with Character
  characterId: uuid (primary key, FK → Character)
  strength: int
  constitution: int
  dexterity: int
```

Stats have their own table: they change together (the awakening, later training and race attributes) and their list grows, while identity and progression (name, race, later level and XP) stay on `Character`. The character and its stats row are created in one transaction (a nested `create`). Inside the table, stats are columns, not rows of a key-value table: a new stat always comes with code that gives it an effect, so it is added with a migration (a column with a default) and a key in `STAT_KEYS`, and every stat stays typed.

No location yet: the starting location, and the row that unlocks it for a new character, arrive with `docs/features/04-starting-location.md`.

## Endpoints (apps/api)

Both require a valid JWT (global `JwtAuthGuard`).

- `GET /characters/me` → `200 CharacterResponse`, or `404 CHARACTER_NOT_FOUND` when the player has no character yet. The web app uses it to decide between the game and `/awakening`, and later for the character column of the game layout.
- `POST /characters` → `201 CharacterResponse`. Body (`createCharacterSchema`, `z.strictObject`):

  ```json
  {
    "name": "Ölrun",
    "race": "dwarf",
    "statPoints": { "strength": 2, "constitution": 0, "dexterity": 1 }
  }
  ```

  Errors: `400 VALIDATION_FAILED` (name, race, an unknown field, or points that are negative, not integers, or don't sum to 3; `details` name the field), `409 CHARACTER_ALREADY_EXISTS`, `409 CHARACTER_NAME_TAKEN`.

`CharacterResponse`:

```json
{
  "id": "…",
  "name": "Ölrun",
  "race": "dwarf",
  "stats": { "strength": 3, "constitution": 1, "dexterity": 2 },
  "createdAt": "2026-12-04T12:00:00.000Z"
}
```

New error codes in `API_ERROR_CODES`: `CHARACTER_NOT_FOUND`, `CHARACTER_ALREADY_EXISTS`, `CHARACTER_NAME_TAKEN`.

## Edge cases to handle

- Player already has a character → `409 CHARACTER_ALREADY_EXISTS`; the web app sends them to `/play`.
- Two creation requests at once for the same player, or two players taking the same name at once → the database's unique indexes decide; the service maps Prisma's `P2002` to the right 409 by the index that failed, as `register` does for a duplicate email (`docs/REFACTOR.md` API-04).
- Name taken in another case ("GERALT" after "Geralt") → `409 CHARACTER_NAME_TAKEN`.
- Name empty, only whitespace, too short or long, or with digits or other characters → `400 VALIDATION_FAILED`.
- Race not in `RACE_KEYS` → `400 VALIDATION_FAILED`.
- Stat points: a missing stat, a negative or fractional value, or a sum other than 3 → `400 VALIDATION_FAILED`.
- Final stats or any other extra field sent by the client → `400 VALIDATION_FAILED` (`unrecognized_keys`).

## Tests to write

- Unit (`packages/shared`): `createCharacterSchema`: name rules (trim, length, letters and separators, examples above), race, stat points (missing, negative, fractional, sum).
- Unit (`apps/api`): `calculateStartingStats` adds the base to each stat's points.
- Integration (`apps/api`, against a real Postgres, `docs/DECISIONS.md` #027):
  - `GET /characters/me` before creation → 404 `CHARACTER_NOT_FOUND`; after → the character;
  - full creation → 201 with the computed stats, and the same character from `GET /characters/me`;
  - a second character for the same player → 409 `CHARACTER_ALREADY_EXISTS`;
  - a name another player took, in another case → 409 `CHARACTER_NAME_TAKEN`;
  - invalid race, invalid points, an extra field → 400 `VALIDATION_FAILED` and no row;
  - without a token → 401.
- Web (web slice): the `/play` ↔ `/awakening` redirects, and the story's form (planned with the web slice).

## Deviations from spec

- Stats moved from columns on `characters` to their own 1:1 table, `character_stats` (decided 2026-12-07 while building the API slice): the `Character` model was about to collect unrelated fields (stats now, energy, level and location later). The API response is unchanged.
