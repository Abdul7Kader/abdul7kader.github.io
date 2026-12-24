// Letztes Kapitel „Ihr Unternehmen“: Foto mit dem Firmennamen auf dem T-Shirt, Gesprächsfragen und Kontakt.
import { useEffect, useRef, useState } from 'preact/hooks';
import { EXPLORABLE_CHAPTERS, FINALE } from '#shared/contracts/chapters.ts';
import {
    answeredCount,
    CHAPTER_COUNT,
    discoveredCount,
    gameRecord,
    MAX_STARS,
    rightAnswerCount,
    totalStars
} from '#domain/progress/progress.ts';
import { useApp, useI18n, useProgress, useResume } from '../../app-context.ts';
import { ExternalLink, phoneLink } from '../../components/external-link.tsx';
import { Icon } from '../../components/icon.tsx';
import { CHAPTER_APPEARANCE } from '../../theme/chapters.ts';
import { ShirtPhoto } from './shirt-photo.tsx';

const COMPANY_MAX_LENGTH = 28;
const CONFETTI = { first: 160, second: 120, gapMs: 600 };

function CompanyField({ onSubmit }: { onSubmit: () => void }) {
    const { progress } = useApp().services;
    const { t } = useI18n();
    const [company, setCompany] = useState(() => progress.get().company);
    const input = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (!company) input.current?.focus({ preventScroll: true });
    }, []);
    const change = (value: string) => {
        setCompany(value);
        progress.setCompany(value);
    };
    return (
        <label class="firm">
            <span>{t('finale.firmLabel')}</span>
            <input
                ref={input}
                id="firm-input"
                type="text"
                maxLength={COMPANY_MAX_LENGTH}
                autoComplete="organization"
                placeholder={t('finale.firmPlaceholder')}
                value={company}
                onInput={(event) => change(event.currentTarget.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' && company.trim()) {
                        event.preventDefault();
                        onSubmit();
                    }
                }}
            />
            <small>{t('finale.firmHint')}</small>
        </label>
    );
}

/** Rückblick: was der Besucher erfahren und erspielt hat */
function Insights() {
    const { t } = useI18n();
    const { resume } = useResume();
    const progress = useProgress();
    return (
        <div class="cert">
            <div class="cert-head">
                <span class="kicker">{t('finale.insights', { name: resume.firstName })}</span>
                <span class="total">⭐ {t('finale.starsTotal', { n: totalStars(progress), max: MAX_STARS })}</span>
            </div>
            <ul class="cert-list">
                {EXPLORABLE_CHAPTERS.map((id) => {
                    const {
                        colors: [color],
                        icon
                    } = CHAPTER_APPEARANCE[id];
                    const { stars } = gameRecord(progress, id);
                    return (
                        <li class="got" key={id}>
                            <b style={{ '--bc': color }}>
                                <Icon name={icon} />
                            </b>
                            <span>
                                <strong>{resume.stations[id].badge}</strong>
                                <small>{resume.stations[id].title}</small>
                                {stars > 0 && <span class="st">{'★'.repeat(stars)}</span>}
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

export function Finale() {
    const {
        flow,
        services: { progress: progressService, sound },
        world
    } = useApp();
    const { t } = useI18n();
    const { resume } = useResume();
    const progress = useProgress();
    const { story, questions } = resume.stations[FINALE];
    const { phone, linkedin } = resume.contact;
    const discovered = discoveredCount(progress);

    useEffect(() => {
        progressService.visit(FINALE);
        sound.play('fanfare');
        world.throwConfetti(CONFETTI.first);
        const timer = setTimeout(() => world.throwConfetti(CONFETTI.second), CONFETTI.gapMs);
        return () => clearTimeout(timer);
    }, []);

    const contact = (question?: string) => flow.open('contact', { question });
    const openCv = () => {
        flow.closeStation();
        flow.open('cv', { returnTo: 'world' });
    };

    return (
        <div class="finale">
            <div class="finale-top">
                <ShirtPhoto src={resume.finaleImage} label={t('finale.photoLabel', { name: resume.name })} company={progress.company} />
                <div class="finale-act">
                    <CompanyField onSubmit={() => contact()} />
                    <div class="firm-next">
                        <button type="button" class="btn primary big" onClick={() => contact()}>
                            <Icon name="send" /> <span>{t('finale.contactName', { name: resume.contactName })}</span>
                        </button>
                    </div>
                    <section class="ask-me">
                        <h3>{t('finale.askTitle')}</h3>
                        <p>{t('finale.askHint')}</p>
                        <div class="ask-list">
                            {questions.map((question) => (
                                <button type="button" key={question} onClick={() => contact(question)}>
                                    <Icon name="chat" />
                                    <span>{question}</span>
                                </button>
                            ))}
                        </div>
                    </section>
                </div>
            </div>
            <h3 class="finale-title">
                {discovered === CHAPTER_COUNT ? t('finale.allExplored') : t('finale.explored', { done: discovered, total: CHAPTER_COUNT })}
            </h3>
            {answeredCount(progress) > 0 && (
                <p class="finale-guess">{t('finale.guessed', { n: rightAnswerCount(progress), total: CHAPTER_COUNT })}</p>
            )}
            <p class="finale-text">{story}</p>
            <Insights />
            <div class="cta">
                <button type="button" class="btn ghost" onClick={openCv}>
                    <Icon name="file" /> {t('finale.cvAndPdf')}
                </button>
                {phone && (
                    <a class="btn ghost" href={phoneLink(phone)}>
                        <Icon name="phone" /> {phone}
                    </a>
                )}
                {linkedin && (
                    <ExternalLink class="btn ghost" href={linkedin}>
                        <Icon name="linkedin" /> LinkedIn
                    </ExternalLink>
                )}
            </div>
        </div>
    );
}
