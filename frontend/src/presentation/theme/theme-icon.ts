import type { Theme } from '#application/ports.ts';
import type { IconName } from '../components/icon.tsx';

export const THEME_ICON: Record<Theme, IconName> = { light: 'sun', dark: 'moon' };
