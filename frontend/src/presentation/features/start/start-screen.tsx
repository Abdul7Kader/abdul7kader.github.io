import { useEffect, useRef } from 'preact/hooks';
import { CHAPTER_COUNT, discoveredCount } from '#domain/progress/progress.ts';
import { useApp, useI18n, useProgress, useResume } from '../../app-context.ts';
import { Icon, type IconName } from '../../components/icon.tsx';
import { TextWithElement } from '../../components/rich-text.tsx';
import { PlayerCard } from './player-card.tsx';
import { PreferenceButtons } from './preference-buttons.tsx';
import { useCardTilt } from './use-card-tilt.ts';

const NAME_PLACEHOLDER = '{name}';

/** Personalisierte Begrüßung, wenn der Link Name oder Firma mitbringt (?name=…&firma=…) */
function useGreeting(): { text: string; personal: boolean } {
    const { visitorName: name } = useApp().services;
    const { company: firm } = useProgress();
    const { t } = useI18n();
    if (name && firm) return { text: t('start.greetNameFirm', { name, firm }), personal: true };
    if (firm) return { text: t('start.greetFirm', { firm }), personal: true };
    if (name) return { text: t('start.greetName', { name }), personal: true };
    return { text: t('start.greet'), personal: false };
}

function Fact({ icon, label, main, detail }: { icon: IconName; label: string; main: string; detail: string }) {
    return (
        <li>
            <Icon name={icon} />
            <span>
                <small>{label}</small>
                <b>{main}</b> <span>{detail}</span>
            </span>
        </li>
    );
}

/** Aktuelle Stelle und Studium – danach suchen Personalverantwortliche zuerst. */
function KeyFacts() {
    const { t } = useI18n();
    const {
        primaryRole,
        education: [study]
    } = useResume().profile;
    return (
        <ul class="start-facts">
            {primaryRole && <Fact icon="work" label={t('start.nowJob')} main={primaryRole.role} detail={primaryRole.company} />}
            {study && <Fact icon="school" label={t('start.nowStudy')} main={study.title} detail={study.institution} />}
        </ul>
    );
}

export function StartScreen() {
    const { flow, services } = useApp();
    const { t, language } = useI18n();
    const { resume } = useResume();
    const greeting = useGreeting();
    const discovered = discoveredCount(useProgress());
    const playButton = useRef<HTMLButtonElement>(null);
    const { onPointerMove, onPointerLeave, cardRef } = useCardTilt(services.device);
    useEffect(() => playButton.current?.focus({ preventScroll: true }), []);

    return (
        <section id="start" class="overlay" onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
            <PreferenceButtons />
            <div class="start-wrap">
                <div class="start-copy">
                    <p class={`eyebrow ${greeting.personal ? 'personal' : ''}`}>{greeting.text}</p>
                    <h1>
                        <TextWithElement text={t('start.hello')} placeholder={NAME_PLACEHOLDER}>
                            <span class="hl">{resume.firstName}</span>
                        </TextWithElement>
                    </h1>
                    <p class="role">{resume.title}</p>
                    <p class="tagline">{resume.tagline}</p>
                    <KeyFacts />
                    <div class="start-buttons">
                        <button type="button" ref={playButton} class="cta-btn primary" onClick={flow.start}>
                            <span class="cta-ic">▶</span>
                            <span class="cta-txt">
                                <b>{discovered ? t('start.continue') : t('start.play')}</b>
                                <small>{t('start.playSub')}</small>
                            </span>
                            <kbd>Enter</kbd>
                        </button>
                        <button type="button" class="cta-btn ghost" onClick={() => flow.open('cv', { returnTo: 'start' })}>
                            <span class="cta-ic">⚡</span>
                            <span class="cta-txt">
                                <b>{t('start.cv')}</b>
                                <small>{t('start.cvSub')}</small>
                            </span>
                            <kbd>L</kbd>
                        </button>
                    </div>
                    <p class="start-foot">
                        {discovered ? t('start.footBack', { done: discovered, total: CHAPTER_COUNT }) : t('start.foot')}
                    </p>
                    <p class="start-legal">
                        <a href={`datenschutz.html?lang=${language}`}>{t('start.privacy')}</a>
                    </p>
                </div>
                <PlayerCard cardRef={cardRef} />
            </div>
        </section>
    );
}
