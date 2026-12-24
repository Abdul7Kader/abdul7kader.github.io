// Bilder aller Ansichten: npm run screenshots (siehe tests/e2e/screenshots.visual.ts)
import config from './playwright.config.ts';

export default { ...config, testMatch: '**/*.visual.ts' };
