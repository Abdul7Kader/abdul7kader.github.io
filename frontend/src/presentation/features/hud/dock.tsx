import { useRef } from 'preact/hooks';
import { EXPLORABLE_CHAPTERS } from '#shared/contracts/chapters.ts';
import { useApp, useI18n, useProgress, useResume } from '../../app-context.ts';
import { Icon } from '../../components/icon.tsx';
import { CHAPTER_APPEARANCE } from '../../theme/chapters.ts';

function SkillStars() {
    const { world } = useApp();
    const { t } = useI18n();
    const { length } = useProgress().collectedSkills;
    // Ein neuer Schlüssel startet die kurze Hüpf-Animation von vorn.
    return (
        <div id="tokens" key={length} class={length ? 'bump' : ''} title={t('hud.tokens')}>
            <span class="tk-ic">⭐</span>
            <b>{length}</b>
            <span>
                /<span>{world.skillCount}</span>
            </span>
        </div>
    );
}

function Strengths() {
    const { t } = useI18n();
    const { resume } = useResume();
    const { visited } = useProgress();
    const visitedBefore = useRef(visited).current; // nur neu Entdecktes dreht sich herein
    return (
        <div id="hud-badges" title={t('hud.badges')}>
            {EXPLORABLE_CHAPTERS.map((id) => {
                const discovered = visited.has(id);
                const { badge } = resume.stations[id];
                const {
                    colors: [color],
                    icon
                } = CHAPTER_APPEARANCE[id];
                return (
                    <span
                        key={id}
                        class={`hb ${discovered ? 'got' : ''} ${discovered && !visitedBefore.has(id) ? 'fresh' : ''}`}
                        title={discovered ? badge : `${badge} ${t('hud.badgeOpen')}`}
                        style={{ '--bc': color }}
                    >
                        <Icon name={icon} />
                    </span>
                );
            })}
        </div>
    );
}

/** Unten links: gesammelte Skill-Sterne und entdeckte Stärken */
export function Dock() {
    return (
        <div id="dock" class="glass">
            <SkillStars />
            <Strengths />
        </div>
    );
}
