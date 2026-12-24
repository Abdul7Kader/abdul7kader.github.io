import type { Ref } from 'preact';
import { EXPLORABLE_CHAPTERS } from '#shared/contracts/chapters.ts';
import type { Profile } from '#domain/resume/profile.ts';
import type { Translator } from '#application/i18n/translator.ts';
import { useI18n, useProgress, useResume } from '../../app-context.ts';
import { Icon } from '../../components/icon.tsx';
import { CHAPTER_APPEARANCE } from '../../theme/chapters.ts';

interface Stat {
    value: string;
    label: string;
}

function readStats({ developerExperience, languages, countries }: Profile, t: Translator): Stat[] {
    const stats = [
        { value: String(languages.length), label: t('start.languages') },
        { value: String(countries.length), label: t('start.countries') }
    ];
    if (developerExperience) {
        const { unit, amount } = developerExperience;
        stats.unshift({ value: t(`start.${unit}`, { n: amount }), label: t('start.devLabel') });
    }
    return stats;
}

/** Sammelkarte neben der Begrüßung. Zierde – alle Angaben stehen auch im Text. */
export function PlayerCard({ cardRef }: { cardRef: Ref<HTMLDivElement> }) {
    const { t } = useI18n();
    const { visited } = useProgress();
    const { resume, profile } = useResume();
    return (
        <div class="pcard" aria-hidden="true">
            <div class="pcard-in" ref={cardRef}>
                <div class="pc-top">
                    <span class="pc-badge">{t('start.player1')}</span>
                    <span class="pc-status">
                        <i />
                        <span>{resume.cardStatus}</span>
                    </span>
                </div>
                <div class="pc-photo">
                    <img src={resume.profileImage} alt="" width="500" height="500" />
                    <span class="wave">👋</span>
                </div>
                <div class="pc-name">
                    <strong>{resume.name}</strong>
                    <span>{resume.cardRole}</span>
                </div>
                <div class="pc-stats">
                    {readStats(profile, t).map(({ value, label }) => (
                        <div class="stat" key={label}>
                            <b>{value}</b>
                            <span>{label}</span>
                        </div>
                    ))}
                </div>
                <div class="pc-chapters">
                    {EXPLORABLE_CHAPTERS.map((id) => (
                        <span key={id} class={visited.has(id) ? 'got' : ''} title={resume.stations[id].badge}>
                            <Icon name={CHAPTER_APPEARANCE[id].icon} />
                        </span>
                    ))}
                </div>
                <span class="pc-shine" />
            </div>
        </div>
    );
}
