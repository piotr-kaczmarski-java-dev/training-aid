import { englishName, techniqueUrl } from '../domain/technique';
import type { ExerciseDef } from '../domain/types';
import { t } from '../i18n';

/** Shows the exercise's English name; opens YouTube search results for its technique. */
export function TechniqueLink({ ex }: { ex: Pick<ExerciseDef, 'name' | 'nameEn'> }) {
  const name = englishName(ex);
  if (!name) return null;
  return (
    <a
      class="technique-link small"
      href={techniqueUrl(name)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('ex.technique', { name })}
    >
      <span aria-hidden="true">▶</span> {name} · YouTube
    </a>
  );
}
