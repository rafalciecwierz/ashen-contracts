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

  it.each(['Zbyszko', 'Ölrun', "Mal'ak", 'Anne-Marie', 'Jan Kowal', 'Kai'])(
    'accepts the name %j',
    (name) => {
      expect(createCharacterSchema.safeParse({ ...valid, name }).success).toBe(
        true,
      );
    },
  );

  it('accepts "Ö" typed as "O" plus a combining diaeresis and stores it as one letter', () => {
    const result = createCharacterSchema.safeParse({
      ...valid,
      name: 'O\u0308lrun',
    });

    expect(result.data?.name).toBe('Ölrun');
  });

  it.each([
    ['empty', ''],
    ['only whitespace', '   '],
    ['shorter than 3 characters once trimmed', '  Al '],
    ['longer than 20 characters', 'Abcdefghijklmnopqrstu'],
    ['spelled with a digit', 'R2D2'],
    ['written with two separators in a row', 'Bob--Bob'],
    ['starting with a separator', '-Bob'],
    ['ending with a separator', "Bob'"],
    ['containing a symbol', 'Bob!'],
    ['markup', '<b>Bob</b>'],
  ])(
    'rejects a name that is %s, with every issue on the name field',
    (_case, name) => {
      const result = createCharacterSchema.safeParse({ ...valid, name });

      expect(result.success).toBe(false);
      expect(
        result.error?.issues.every((issue) => issue.path.join('.') === 'name'),
      ).toBe(true);
    },
  );

  it.each(['troll', 'Dwarf', '', 1])('rejects the race %j', (race) => {
    const result = createCharacterSchema.safeParse({ ...valid, race });

    expect(result.error?.issues.map((issue) => issue.path)).toEqual([['race']]);
  });

  it.each([
    ['all three on one stat', { strength: 3, constitution: 0, dexterity: 0 }],
    ['one on each stat', { strength: 1, constitution: 1, dexterity: 1 }],
  ])('accepts stat points with %s', (_case, statPoints) => {
    expect(
      createCharacterSchema.safeParse({ ...valid, statPoints }).success,
    ).toBe(true);
  });

  it.each([
    ['fewer than 3 in total', { strength: 1, constitution: 0, dexterity: 1 }],
    ['more than 3 in total', { strength: 2, constitution: 1, dexterity: 1 }],
    ['a negative value', { strength: 4, constitution: -1, dexterity: 0 }],
    ['a fraction', { strength: 1.5, constitution: 1.5, dexterity: 0 }],
    ['a stat missing', { strength: 2, constitution: 1 }],
    [
      'an unknown stat',
      { strength: 1, constitution: 1, dexterity: 1, luck: 0 },
    ],
  ])('rejects stat points with %s', (_case, statPoints) => {
    const result = createCharacterSchema.safeParse({ ...valid, statPoints });

    expect(result.success).toBe(false);
    expect(
      result.error?.issues.every((issue) => issue.path[0] === 'statPoints'),
    ).toBe(true);
  });

  it('rejects final stats sent instead of points', () => {
    const result = createCharacterSchema.safeParse({
      ...valid,
      stats: { strength: 9, constitution: 9, dexterity: 9 },
    });

    expect(result.error?.issues).toMatchObject([
      { code: 'unrecognized_keys', keys: ['stats'] },
    ]);
  });
});
