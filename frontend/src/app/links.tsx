// Einstieg der Linkseite /links/
import { render } from 'preact';
import { detectLanguage } from '#application/i18n/i18n.ts';
import { createResumeRepository } from '#infrastructure/api-client.ts';
import { readParameter } from '#infrastructure/browser.ts';
import { createLocalSettingsStorage } from '#infrastructure/local-settings-storage.ts';
import { LinksPage } from '#presentation/links/links-page.tsx';
import '#presentation/styles/links.css';

/** Hauptverzeichnis, von /links/ aus gesehen */
const HOME = '../';

const language = detectLanguage(readParameter('lang'), createLocalSettingsStorage(), navigator.languages);
const resume = await createResumeRepository(HOME).load(language);
const host = document.getElementById('app');
document.title = `Links – ${resume.name}`;
if (host) render(<LinksPage resume={resume} language={language} home={HOME} />, host);
