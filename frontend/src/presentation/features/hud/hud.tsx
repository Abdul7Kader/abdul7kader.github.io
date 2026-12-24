import type { ComponentChildren } from 'preact';
import { CHAPTER_COUNT, discoveredCount, nextChapter } from '#domain/progress/progress.ts';
import { otherLanguage } from '#application/i18n/i18n.ts';
import { useApp, useI18n, useProgress, useResume, useStore } from '../../app-context.ts';
import { Icon } from '../../components/icon.tsx';
import { CHAPTER_APPEARANCE } from '../../theme/chapters.ts';
import { THEME_ICON } from '../../theme/theme-icon.ts';

const PERCENT = 100;

function ProfileButton() {
    const { flow } = useApp();
    const { t } = useI18n();
    const { resume } = useResume();
    const done = discoveredCount(useProgress());
    return (
        <button
            type="button"
            id="hud-profile"
            class="glass"
            title={t('hud.journeyKey')}
            aria-label={t('hud.journeyKey')}
            onClick={() => flow.open('journey', {})}
        >
            <span class="ring" style={{ '--p': Math.round((done / CHAPTER_COUNT) * PERCENT) }}>
                <img id="hud-photo" src={resume.profileImage} alt="" />
            </span>
            <span class="hud-id">
                <strong>{resume.name}</strong>
                <span id="hud-progress-label">
                    {done === CHAPTER_COUNT ? t('hud.allDone') : t('hud.progress', { done, total: CHAPTER_COUNT })}
                </span>
            </span>
        </button>
    );
}

function NextGoalButton() {
    const { flow } = useApp();
    const { t } = useI18n();
    const { resume } = useResume();
    const next = nextChapter(useProgress());
    if (!next) return null;
    const {
        colors: [color],
        emoji
    } = CHAPTER_APPEARANCE[next];
    return (
        <button
            type="button"
            id="objective"
            class="glass quest"
            title={t('hud.autoWalk')}
            aria-label={t('hud.autoWalk')}
            style={{ borderLeftColor: color }}
            onClick={flow.walkToNext}
        >
            <span class="q-kicker">
                <i />
                <span>{t('hud.nextGoal')}</span>
            </span>
            <span class="q-title">
                {emoji} {resume.stations[next].title}
            </span>
            <span class="q-go">
                <span>{t('hud.walkThere')}</span> <kbd>G</kbd>
            </span>
        </button>
    );
}

interface HudButtonProps {
    id: string;
    class: string;
    title: string;
    onClick: () => void;
    children: ComponentChildren;
}

function HudButton({ id, class: className, title, onClick, children }: HudButtonProps) {
    return (
        <button type="button" id={id} class={`hbtn ${className}`} title={title} aria-label={title} onClick={onClick}>
            {children}
        </button>
    );
}

function ThemeAndLanguageButtons() {
    const { i18n, sound, theme } = useApp().services;
    const { t, language } = useI18n();
    const current = useStore(theme);
    const toggleTheme = () => {
        sound.play('click');
        theme.toggle();
    };
    const switchLanguage = () => {
        sound.play('click');
        void i18n.setLanguage(otherLanguage(language));
    };
    return (
        <>
            <HudButton id="btn-theme" class="glass icon" title={t('hud.theme', { mode: t(`theme.${current}`) })} onClick={toggleTheme}>
                <Icon name={THEME_ICON[current]} />
            </HudButton>
            <HudButton id="btn-lang" class="glass icon lang-btn" title={t('hud.langSwitch')} onClick={switchLanguage}>
                <span class="lang-code">{t('hud.langOther')}</span>
            </HudButton>
        </>
    );
}

function AudioButtons() {
    const { sound } = useApp().services;
    const { t } = useI18n();
    const state = useStore(sound);
    return (
        <>
            <HudButton id="btn-sound" class={`glass icon ${state.sound ? '' : 'off'}`} title={t('hud.sound')} onClick={sound.toggleSound}>
                <Icon name={state.sound ? 'volume' : 'mute'} />
            </HudButton>
            <HudButton id="btn-music" class={`glass icon ${state.music ? '' : 'off'}`} title={t('hud.music')} onClick={sound.toggleMusic}>
                <Icon name="music" />
            </HudButton>
        </>
    );
}

export function Hud() {
    const { flow } = useApp();
    const { t } = useI18n();
    return (
        <header id="hud">
            <div class="hud-left">
                <ProfileButton />
                <NextGoalButton />
            </div>
            <div class="hud-right">
                <HudButton id="btn-search" class="glass search" title={t('hud.searchKey')} onClick={() => flow.open('palette', {})}>
                    <Icon name="search" />
                    <span class="lbl">{t('hud.search')}</span>
                    <kbd class="lbl">{t('hud.ctrlK')}</kbd>
                </HudButton>
                <HudButton id="btn-contact" class="accent" title={t('hud.contactTitle')} onClick={() => flow.open('contact', {})}>
                    <Icon name="send" />
                    <span class="lbl">{t('hud.contactNow')}</span>
                    <span class="lbl-s">{t('hud.contactShort')}</span>
                </HudButton>
                <HudButton id="btn-cv" class="dark" title={t('hud.cvKey')} onClick={() => flow.open('cv', { returnTo: 'world' })}>
                    <Icon name="file" />
                    <span class="lbl">{t('hud.cv')}</span>
                </HudButton>
                <ThemeAndLanguageButtons />
                <HudButton id="btn-map" class="glass icon" title={t('hud.journeyKey')} onClick={() => flow.open('journey', {})}>
                    <Icon name="map" />
                </HudButton>
                <AudioButtons />
            </div>
        </header>
    );
}
