import { describe, expect, it } from 'vitest';
import { createCharacterSchema } from './character.schema.js';

const valid = {
  name: 'Ölrun',
  race: 'dwarf',
  statPoints: { strength: 2, constitution: 0, dexterity: 1 },
};

describe('createCharacterSchema', () => {
  it('accepts a valid character and trims the name', () => {
    const result = createCharacterSchema.safeParse({
      ...valid,
      name: '  Ölrun ',
    });

    expect(result.data).toEqual(valid);
  });
});
