import { Fragment } from 'preact';
import { useState } from 'preact/hooks';
import { useI18n, useResume } from '../../../app-context.ts';
import { ExternalLink, withoutProtocol } from '../../../components/external-link.tsx';
import { Icon } from '../../../components/icon.tsx';
import { GithubActivity } from '../../github/github-activity.tsx';

function GithubCard({ url }: { url: string }) {
    const { t } = useI18n();
    return (
        <ExternalLink class="gh-card" href={url}>
            <span class="gh-ic">
                <Icon name="github" />
            </span>
            <span>
                <strong>{t('facts.myGithub')}</strong>
                <small>{withoutProtocol(url)}</small>
            </span>
            <span class="gh-go">{t('facts.open')} ↗</span>
        </ExternalLink>
    );
}

export function LabFacts() {
    const { t } = useI18n();
    const { aiSkills, skills, contact } = useResume().resume;
    const [activityLoaded, setActivityLoaded] = useState(false);
    return (
        <>
            <h3>{t('facts.aiSkills')}</h3>
            <div class="ai-grid">
                {aiSkills.map(({ name, text }) => (
                    <div class="ai-item" key={name}>
                        <strong>{name}</strong>
                        <span>{text}</span>
                    </div>
                ))}
            </div>
            {skills.map(({ name, items, note }) => (
                <Fragment key={name}>
                    <h3>
                        {name}
                        {note && (
                            <>
                                {' '}
                                <small class="h-note">{note}</small>
                            </>
                        )}
                    </h3>
                    <div class="chips">
                        {items.map((item) => (
                            <span class="chip" key={item}>
                                {item}
                            </span>
                        ))}
                    </div>
                </Fragment>
            ))}
            <h3>{t('facts.workingOn')}</h3>
            <GithubActivity onLoaded={() => setActivityLoaded(true)} />
            {/* Die Aktivität verlinkt das Profil selbst; die Karte ist nur der Ersatz ohne Daten. */}
            {!activityLoaded && contact.github && <GithubCard url={contact.github} />}
        </>
    );
}
