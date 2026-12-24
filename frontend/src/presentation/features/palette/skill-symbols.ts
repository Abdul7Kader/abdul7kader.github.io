/** Emoji je Kenntnis – nur in der Suche, die zur verspielten Bedienung gehört */
const SYMBOLS: Record<string, string> = {
    java: '☕',
    c: '🔧',
    'c++': '⚙️',
    javascript: '🟨',
    css: '🎨',
    sql: '🗄️',
    html: '🌐',
    r: '📊',
    linux: '🐧',
    jira: '📋',
    github: '🐙',
    git: '🌿',
    python: '🐍',
    typescript: '🔷',
    react: '⚛️',
    docker: '🐳',
    'node.js': '🟩',
    'express.js': '🚂',
    sqlite: '🪶',
    'microsoft sql server': '🗄️',
    gitlab: '🦊',
    windows: '🪟',
    'claude code': '🤖',
    'openai codex': '🧠',
    'bmc helix itsm': '🧾',
    itil: '📘'
};
const FALLBACK = '✨';

export const skillSymbol = (name: string): string => SYMBOLS[name.toLowerCase()] ?? FALLBACK;
