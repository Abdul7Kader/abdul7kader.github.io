import { MAX_STARS_PER_GAME } from '#domain/progress/progress.ts';

/** Sterne als Text, z. B. „★★☆“ */
export const starText = (count: number): string => '★'.repeat(count) + '☆'.repeat(MAX_STARS_PER_GAME - count);
