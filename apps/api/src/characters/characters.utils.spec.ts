import { describe, expect, it } from 'vitest';
import { calculateStartingStats } from './characters.utils';

describe('calculateStartingStats', () => {
  it('adds the base value of 1 to the points of each stat', () => {
    expect(
      calculateStartingStats({ strength: 2, constitution: 0, dexterity: 1 }),
    ).toEqual({ strength: 3, constitution: 1, dexterity: 2 });
  });
});
