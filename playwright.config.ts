// End-to-End-Tests gegen die gebaute Seite (vorher: npm run build).
//   npm run test:e2e
//   BROWSER=firefox npm run test:e2e      anderer Browser: chromium, firefox, webkit
import { defineConfig, devices, type Project } from '@playwright/test';

const PORT = 4173;
const BROWSERS = ['chromium', 'firefox', 'webkit'] as const;
const browserName = BROWSERS.find((name) => name === process.env.BROWSER) ?? 'chromium';
const iPhone = devices['iPhone 13'];

const projects: Project[] = [
    { name: 'desktop', use: { browserName, viewport: { width: 1366, height: 860 } } },
    // Firefox kennt keine Handy-Emulation; dort bleibt es bei der Bildschirmgröße.
    { name: 'handy', use: { ...iPhone, browserName, isMobile: browserName === 'firefox' ? undefined : true } }
];

export default defineConfig({
    testDir: 'tests/e2e',
    outputDir: 'test-results',
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 1 : 0,
    reporter: 'list',
    // Weniger Bewegung: Pulsierende Knöpfe gelten für Playwright sonst nie als ruhig genug zum Anklicken.
    use: { baseURL: `http://127.0.0.1:${PORT}`, contextOptions: { reducedMotion: 'reduce' }, trace: 'off' },
    projects,
    webServer: {
        command: `npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
        url: `http://127.0.0.1:${PORT}`,
        reuseExistingServer: !process.env.CI
    }
});
