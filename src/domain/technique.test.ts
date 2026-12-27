import { describe, expect, it } from 'vitest';
import { englishName, techniqueUrl } from './technique';

describe('englishName', () => {
  it.each([
    ['Bułgarski przysiad', 'Bulgarian split squat'],
    ['Martwy ciąg rumuński', 'Romanian deadlift'],
    ['Plank', 'Plank'],
    ['Prostowanie nóg na maszynie', 'Leg extension'],
    ['Przysiad sumo', 'Dumbbell sumo squat'],
    ['Szrugsy', 'Dumbbell shrug'],
    ['Uginanie młotkowe', 'Hammer curl'],
    ['Uginanie ramion ze sztangą', 'Barbell curl'],
    ['Wiosłowanie sztangą', 'Bent-over barbell row'],
    ['Wiosłowanie sztangą podchwytem', 'Underhand barbell row'],
    ['Wyciskanie hantli nad głowę', 'Dumbbell overhead press'],
    ['Wyciskanie leżąc na ławce poziomej', 'Bench press'],
    ['WZNOSY BOKIEM', 'Dumbbell lateral raise'],
  ])('translates %s', (name, expected) => {
    expect(englishName({ name })).toBe(expected);
  });

  it("prefers the user's own English name", () => {
    expect(englishName({ name: 'Szrugsy', nameEn: ' Barbell shrug ' })).toBe('Barbell shrug');
  });

  it('keeps unknown and already English names', () => {
    expect(englishName({ name: 'Barbell back squat', nameEn: '' })).toBe('Barbell back squat');
    expect(englishName({ name: 'Ćwiczenie własne' })).toBe('Ćwiczenie własne');
  });
});

it('techniqueUrl escapes the query', () => {
  expect(techniqueUrl('Squat & press')).toBe(
    'https://www.youtube.com/results?search_query=Squat%20%26%20press%20proper%20form',
  );
});
