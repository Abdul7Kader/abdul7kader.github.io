import { useMemo } from 'preact/hooks';
import { CHAPTERS, EXPLORABLE_CHAPTERS, type ChapterId, type ExplorableChapterId } from '#shared/contracts/chapters.ts';
import { nextChapter, type Progress } from '#domain/progress/progress.ts';
import type { Searchable } from '#domain/search.ts';
import { otherLanguage, type I18nState } from '#application/i18n/i18n.ts';
import type { ResumeView } from '#application/resume-service.ts';
import { useApp, useI18n, useProgress, useResume, type App } from '../../app-context.ts';
import { withoutProtocol } from '../../components/external-link.tsx';
import { formatEmployer, formatPeriod, formatSchool } from '../../format.ts';
import { CHAPTER_APPEARANCE } from '../../theme/chapters.ts';
import { skillSymbol } from './skill-symbols.ts';

export interface PaletteEntry extends Searchable {
    group: 'actions' | 'chapters' | 'content';
    symbol: string;
    shortcut?: string;
    run: () => void;
}

interface Context extends ResumeView {
    app: App;
    i18n: I18nState;
    progress: Progress;
}

/** Bei gleich gutem Treffer steht ein Inhalt vor Aktionen und Kapiteln. */
const CONTENT_BOOST = 0.5;

function actionEntries({ app, i18n: { t, language }, progress, resume }: Context): PaletteEntry[] {
    const { flow, services } = app;
    const { email, github } = resume.contact;
    const next = nextChapter(progress);
    const soundOn = services.sound.get().sound;
    const entry = (
        key: 'cv' | 'pdf' | 'journey' | 'contact' | 'backstage' | 'lang' | 'theme',
        symbol: string,
        run: () => void,
        shortcut?: string
    ): PaletteEntry => ({
        group: 'actions',
        symbol,
        title: t(`palette.${key}`),
        subtitle: t(`palette.${key}Sub`),
        keywords: t(`palette.${key}Q`),
        run,
        shortcut
    });
    return [
        entry('cv', '📄', () => flow.open('cv', { returnTo: 'world' }), 'L'),
        entry('pdf', '📄', () => flow.open('cv', { returnTo: 'world', savePdf: true })),
        entry('journey', '🗺️', () => flow.open('journey', {}), 'M'),
        ...(next
            ? [
                  {
                      group: 'actions' as const,
                      symbol: '🎯',
                      title: t('palette.next', { title: resume.stations[next].title }),
                      subtitle: t('palette.nextSub'),
                      keywords: t('palette.nextQ'),
                      shortcut: 'G',
                      run: () => flow.walkTo(next)
                  }
              ]
            : []),
        {
            group: 'actions',
            symbol: soundOn ? '🔇' : '🔊',
            title: t(soundOn ? 'palette.soundOff' : 'palette.soundOn'),
            subtitle: t('palette.soundSub'),
            keywords: t('palette.soundQ'),
            run: services.sound.toggleSound
        },
        entry('contact', '✉️', () => flow.open('contact', {})),
        ...(flow.foundAllSkills() ? [entry('backstage', '🎆', () => flow.open('backstage', {}))] : []),
        entry('lang', '🌐', () => void services.i18n.setLanguage(otherLanguage(language))),
        entry('theme', '🌓', services.theme.toggle),
        ...(email
            ? [
                  {
                      group: 'actions' as const,
                      symbol: '✉️',
                      title: t('palette.email'),
                      subtitle: email,
                      keywords: t('palette.contactQ'),
                      run: () => {
                          location.href = `mailto:${email}`;
                      }
                  }
              ]
            : []),
        ...(github
            ? [
                  {
                      group: 'actions' as const,
                      symbol: '🐙',
                      title: t('palette.github'),
                      subtitle: withoutProtocol(github),
                      keywords: 'github code repo',
                      run: () => {
                          open(github, '_blank', 'noopener');
                      }
                  }
              ]
            : [])
    ];
}

function chapterEntries({ app: { flow }, resume }: Context): PaletteEntry[] {
    const number = (id: ChapterId) => (EXPLORABLE_CHAPTERS as readonly ChapterId[]).indexOf(id) + 1;
    return CHAPTERS.map((id) => {
        const station = resume.stations[id];
        const badge = 'badge' in station ? station.badge : '';
        return {
            group: 'chapters',
            symbol: CHAPTER_APPEARANCE[id].emoji,
            title: number(id) ? `${number(id)}. ${station.title}` : station.title,
            subtitle: [station.era, badge].filter(Boolean).join(' · '),
            keywords: station.story,
            run: () => flow.walkTo(id)
        };
    });
}

function contentEntries({ app: { flow, world }, i18n, resume, profile }: Context): PaletteEntry[] {
    const { t } = i18n;
    const entry = (chapter: ExplorableChapterId, symbol: string, title: string, subtitle: string, keywords = ''): PaletteEntry => ({
        group: 'content',
        symbol,
        title,
        subtitle,
        keywords,
        boost: CONTENT_BOOST,
        run: () => {
            world.placePlayerAt(chapter);
            flow.openStation(chapter, { showFacts: true });
        }
    });
    return [
        ...profile.skillNames.map((name) =>
            entry('lab', skillSymbol(name), name, t('palette.skill', { place: resume.stations.lab.title }))
        ),
        ...profile.experience.map((job) =>
            entry('career', '💼', job.role, `${formatEmployer(job)} · ${formatPeriod(job.period, i18n)}`, t('palette.jobQ'))
        ),
        ...profile.academicEducation.map((item) =>
            entry('school', '🎓', item.title, `${formatSchool(item)} · ${formatPeriod(item.period, i18n)}`, t('palette.educationQ'))
        ),
        ...profile.languages.map(({ name, level }) =>
            entry('school', '🗣️', name, t('palette.language', { level }), t('palette.languageQ'))
        ),
        ...resume.projects.map(({ title, tech, detail }) =>
            entry('projects', '🚀', title, t('palette.project', { tech }), `${detail} ${t('palette.projectQ')}`)
        ),
        ...resume.aiSkills.map(({ name, text }) => entry('lab', '🤖', name, t('palette.aiSkill'), `${text} ki ai prompt`)),
        ...resume.volunteer.map(({ title, date, text }) =>
            entry('lake', '💛', title, t('palette.volunteer', { date }), `${text} ${t('palette.volunteerQ')}`)
        ),
        ...resume.hobbies.map(({ name }) => entry('lake', '🏄', name, t('palette.hobby'), t('palette.hobbyQ'))),
        ...profile.countries.map((name) => entry('arrival', '🌍', name, t('palette.country'), t('palette.countryQ')))
    ];
}

export function usePaletteEntries(): PaletteEntry[] {
    const app = useApp();
    const i18n = useI18n();
    const progress = useProgress();
    const view = useResume();
    return useMemo(() => {
        const context = { app, i18n, progress, ...view };
        return [...actionEntries(context), ...chapterEntries(context), ...contentEntries(context)];
    }, [app, i18n, progress, view]);
}
