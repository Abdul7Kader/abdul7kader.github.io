import type { Resume } from '#shared/contracts/resume.ts';
import type { Language } from '#shared/languages.ts';
import { Icon } from '../components/icon.tsx';

const TEXTS: Record<Language, { soon: string; open: string; privacy: string; photo: string }> = {
    de: { soon: 'folgt', open: 'Öffnen', privacy: 'Datenschutz', photo: 'Foto von' },
    en: { soon: 'coming soon', open: 'Open', privacy: 'Privacy', photo: 'Photo of' }
};
const isExternal = (url: string): boolean => /^https?:/.test(url);

function LinkEntry({ link, language }: { link: Resume['links'][number]; language: Language }) {
    const { soon, open } = TEXTS[language];
    const { title, note, url, icon } = link;
    const content = (action: string) => (
        <>
            <span class="link-icon">
                <Icon name={icon} />
            </span>
            <span>
                <strong>{title}</strong>
                <small>{note}</small>
            </span>
            <span class="link-action">{action}</span>
        </>
    );
    if (!url)
        return (
            <li>
                <div class="link soon">{content(soon)}</div>
            </li>
        );
    if (isExternal(url))
        return (
            <li>
                <a class="link" href={url} target="_blank" rel="noopener">
                    {content(`${open} ↗`)}
                </a>
            </li>
        );
    return (
        <li>
            <a class="link" href={url}>
                {content(`${open} →`)}
            </a>
        </li>
    );
}

export function LinksPage({ resume, language, home }: { resume: Resume; language: Language; home: string }) {
    const { privacy, photo } = TEXTS[language];
    return (
        <>
            <img class="photo" src={home + resume.profileImage} alt={`${photo} ${resume.name}`} />
            <h1>{resume.name}</h1>
            <p class="role">{resume.title}</p>
            <ul>
                {resume.links.map((link) => (
                    <LinkEntry key={link.title} link={link} language={language} />
                ))}
            </ul>
            <footer>
                <a href="?lang=de" hreflang="de">
                    Deutsch
                </a>
                <a href="?lang=en" hreflang="en">
                    English
                </a>
                <a href={`${home}datenschutz.html?lang=${language}`}>{privacy}</a>
            </footer>
        </>
    );
}
