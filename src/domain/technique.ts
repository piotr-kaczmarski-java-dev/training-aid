/**
 * "How do I do this exercise?" — an English name and a YouTube search link.
 * Technique videos are far easier to find in English, while plans may use Polish names.
 */
import type { ExerciseDef } from './types';

/**
 * Common Polish gym names → English. Each rule lists word stems that must ALL occur in the name
 * (lower case, no diacritics). First match wins, so keep specific rules above generic ones.
 */
const RULES: [stems: string[], english: string][] = [
  [['bulgarsk'], 'Bulgarian split squat'],
  [['przysiad', 'sumo'], 'Dumbbell sumo squat'],
  [['przysiad', 'sztang', 'plecach'], 'Barbell back squat'],
  [['martwy', 'rumunsk'], 'Romanian deadlift'],
  [['prostowanie nog'], 'Leg extension'],
  [['uginanie nog', 'lezac'], 'Lying leg curl'],
  [['unoszenie nog', 'lezac'], 'Lying leg raise'],
  [['wspiecia', 'jednonoz'], 'Single-leg calf raise'],
  [['wspiecia', 'siedzac'], 'Seated calf raise'],
  [['wioslowanie', 'podchwyt'], 'Underhand barbell row'],
  [['wioslowanie', 'hantl', 'jednoracz'], 'One-arm dumbbell row'],
  [['wioslowanie', 'sztang'], 'Bent-over barbell row'],
  [['wyciskanie', 'francusk'], 'Skull crusher'],
  [['wyciskanie', 'waskim'], 'Close-grip bench press'],
  [['wyciskanie', 'hantl', 'nad glow'], 'Dumbbell overhead press'],
  [['wyciskanie', 'hantl', 'skosn'], 'Incline dumbbell press'],
  [['wyciskanie', 'hantl', 'poziom'], 'Dumbbell bench press'],
  [['wyciskanie', 'poziom'], 'Bench press'],
  [['wyprosty', 'hantl', 'nad glow'], 'Overhead dumbbell triceps extension'],
  [['wznosy', 'bokiem'], 'Dumbbell lateral raise'],
  [['uginanie', 'mlotkow', 'skosn'], 'Incline hammer curl'],
  [['uginanie', 'mlotkow'], 'Hammer curl'],
  [['uginanie ramion', 'sztang', 'ez'], 'EZ-bar curl'],
  [['uginanie ramion', 'sztang'], 'Barbell curl'],
  [['szrugsy'], 'Dumbbell shrug'],
  [['plank'], 'Plank'],
];

function normalize(s: string): string {
  // "ł" has no Unicode decomposition, so NFD alone does not strip it.
  return s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** The user's own English name → built-in translation → the name as it is. */
export function englishName(ex: Pick<ExerciseDef, 'name' | 'nameEn'>): string {
  const own = ex.nameEn?.trim();
  if (own) return own;
  const n = normalize(ex.name);
  return RULES.find(([stems]) => stems.every((s) => n.includes(s)))?.[1] ?? ex.name.trim();
}

/** YouTube search results for the exercise's technique. */
export function techniqueUrl(english: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${english} proper form`)}`;
}
