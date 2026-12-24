/** Symbole, die in den Lebenslauf-Daten verwendet werden dürfen. Gezeichnet werden sie im Frontend (components/icon.tsx). */
export const CONTENT_ICONS = [
    'book',
    'chat',
    'code',
    'coffee',
    'cpu',
    'dumbbell',
    'github',
    'globe',
    'heart',
    'linkedin',
    'mail',
    'moon',
    'music',
    'paddle',
    'play',
    'rocket',
    'school',
    'send',
    'trending',
    'trophy',
    'users',
    'waves',
    'work'
] as const;
export type ContentIcon = (typeof CONTENT_ICONS)[number];
