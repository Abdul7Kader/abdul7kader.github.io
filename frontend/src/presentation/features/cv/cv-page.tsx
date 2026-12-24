// Der Lebenslauf auf einer Seite – für Bildschirm, Druck und PDF.
import type { ComponentChildren, Ref } from 'preact';
import { isCurrent } from '#domain/resume/period.ts';
import { useI18n, useResume } from '../../app-context.ts';
import { ExternalLink, phoneLink, withoutProtocol } from '../../components/external-link.tsx';
import { Icon } from '../../components/icon.tsx';
import { formatEmployer, formatPeriod, formatSchool } from '../../format.ts';
import { GithubActivity } from '../github/github-activity.tsx';
import { CvSidebar } from './cv-sidebar.tsx';

const MAX_TOP_SKILLS = 4;
const MAX_GLANCE_LANGUAGES = 3;
const SEPARATOR = ' · ';

/** Adresse der Seite ohne Dateiname – steht nur auf dem Ausdruck. */
const siteAddress = () => (location.origin + location.pathname).replace(/index\.html$/, '');

function ContactLine() {
    const {
        location: place,
        contact: { email, phone, linkedin, github }
    } = useResume().resume;
    return (
        <p class="cv-contact">
            <span>
                <Icon name="pin" /> {place}
            </span>
            {email && (
                <a href={`mailto:${email}`}>
                    <Icon name="mail" /> {email}
                </a>
            )}
            {phone && (
                <a href={phoneLink(phone)}>
                    <Icon name="phone" /> {phone}
                </a>
            )}
            {linkedin && (
                <ExternalLink href={linkedin}>
                    <Icon name="linkedin" /> LinkedIn
                </ExternalLink>
            )}
            {github && (
                <ExternalLink href={github}>
                    <Icon name="github" /> {withoutProtocol(github)}
                </ExternalLink>
            )}
            <ExternalLink class="only-print" href={siteAddress()}>
                <Icon name="globe" /> {withoutProtocol(siteAddress()).replace(/\/$/, '')}
            </ExternalLink>
        </p>
    );
}

function CvHead() {
    const { t } = useI18n();
    const { name, title, availability, profileImage } = useResume().resume;
    return (
        <header class="cv-head">
            <img src={profileImage} alt={t('cv.photoOf', { name })} />
            <div>
                <h1>{name}</h1>
                <p class="cv-title">{title}</p>
                <p class="cv-avail">
                    <i />
                    {availability}
                </p>
                <ContactLine />
            </div>
        </header>
    );
}

function GlanceItem({ label, value, detail }: { label: string; value: string; detail?: string }) {
    return (
        <div>
            <dt>{label}</dt>
            <dd>
                {value}
                {detail && <small>{detail}</small>}
            </dd>
        </div>
    );
}

/** Angaben, nach denen beim ersten Überfliegen gesucht wird */
function Glance() {
    const { t } = useI18n();
    const {
        primaryRole,
        education: [study],
        strongestSkills,
        languages
    } = useResume().profile;
    return (
        <dl class="cv-glance">
            {primaryRole && <GlanceItem label={t('cv.glance.job')} value={primaryRole.role} detail={primaryRole.company} />}
            {study && <GlanceItem label={t('cv.glance.study')} value={study.title} detail={study.graduation ?? study.institution} />}
            <GlanceItem label={t('cv.glance.stack')} value={strongestSkills.slice(0, MAX_TOP_SKILLS).join(SEPARATOR)} />
            <GlanceItem
                label={t('cv.glance.languages')}
                value={languages
                    .slice(0, MAX_GLANCE_LANGUAGES)
                    .map(({ name }) => name)
                    .join(SEPARATOR)}
            />
        </dl>
    );
}

interface EntryProps {
    date: string;
    title: string;
    subtitle: string;
    current?: boolean;
    remark?: string;
    bullets?: string[];
}

function Entry({ date, title, subtitle, current, remark, bullets }: EntryProps) {
    return (
        <li class={current ? 'current' : ''}>
            <span class="d">{date}</span>
            <div>
                <strong>{title}</strong>
                <span>{subtitle}</span>
                {remark && <em class="cv-noai">{remark}</em>}
                {bullets && (
                    <ul class="cv-bullets">
                        {bullets.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                        ))}
                    </ul>
                )}
            </div>
        </li>
    );
}

function Section({ title, children }: { title: string; children: ComponentChildren }) {
    return (
        <>
            <h2>{title}</h2>
            {children}
        </>
    );
}

function MainColumn() {
    const i18n = useI18n();
    const { t } = i18n;
    const {
        resume: { aiSkills, volunteer },
        profile: { education, experience }
    } = useResume();
    return (
        <div>
            <Section title={t('cv.aiSkills')}>
                <dl class="cv-dl">{aiSkills.map(({ name, text }) => [<dt key={name}>{name}</dt>, <dd key={text}>{text}</dd>])}</dl>
            </Section>
            <Section title={t('cv.experience')}>
                <ol class="cv-tl">
                    {experience.map((job) => (
                        <Entry
                            key={job.role}
                            date={formatPeriod(job.period, i18n)}
                            title={job.role}
                            subtitle={formatEmployer(job)}
                            current={isCurrent(job.period)}
                            remark={[job.badge, job.note].filter(Boolean).join(' – ')}
                            bullets={job.bullets}
                        />
                    ))}
                </ol>
            </Section>
            <Section title={t('cv.education')}>
                <ol class="cv-tl">
                    {education.map((entry) => (
                        <Entry
                            key={entry.title}
                            date={formatPeriod(entry.period, i18n)}
                            title={entry.title}
                            subtitle={formatSchool(entry)}
                            current={isCurrent(entry.period)}
                            bullets={entry.bullets}
                        />
                    ))}
                </ol>
            </Section>
            <div class="no-print cv-gh">
                <Section title={t('cv.github')}>
                    <GithubActivity compact />
                </Section>
            </div>
            <Section title={t('cv.volunteering')}>
                <ol class="cv-tl">
                    {volunteer.map(({ date, title, role }) => (
                        <Entry key={title} date={date} title={title} subtitle={role} />
                    ))}
                </ol>
            </Section>
        </div>
    );
}

export function CvPage({ pageRef }: { pageRef?: Ref<HTMLElement> }) {
    const { summary, strengths } = useResume().resume;
    return (
        <article class="cv-page" ref={pageRef}>
            <CvHead />
            <Glance />
            <p class="cv-summary">{summary}</p>
            <section class="cv-strengths">
                {strengths.map(({ icon, title, text }) => (
                    <div key={title}>
                        <b>
                            <Icon name={icon} />
                        </b>
                        <strong>{title}</strong>
                        <span>{text}</span>
                    </div>
                ))}
            </section>
            <div class="cv-grid">
                <MainColumn />
                <CvSidebar />
            </div>
        </article>
    );
}
