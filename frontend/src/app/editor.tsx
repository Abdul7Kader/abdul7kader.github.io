// Einstieg des Inhalts-Editors /admin.html
import { render } from 'preact';
import { createResumeRepository } from '#infrastructure/api-client.ts';
import { ResumeEditor } from '#presentation/editor/resume-editor.tsx';
import '#presentation/styles/editor.css';

const HOME = import.meta.env.BASE_URL;

const repository = createResumeRepository(HOME);
const [de, en] = await Promise.all([repository.load('de'), repository.load('en')]);
const host = document.getElementById('app');
if (host) render(<ResumeEditor resumes={{ de, en }} siteUrl={new URL(HOME, location.href).href} />, host);
