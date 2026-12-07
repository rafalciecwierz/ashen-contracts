/**
 * Response shape for `GET /characters/me` and `POST /characters`.
 * @see docs/features/02-character-creation.md
 */
export interface CharacterResponse {
  id: string;
  name: string;
  /** A key from `RACE_KEYS`. */
  race: string;
  stats: {
    strength: number;
    constitution: number;
    dexterity: number;
  };
  /** ISO 8601. */
  createdAt: string;
}
