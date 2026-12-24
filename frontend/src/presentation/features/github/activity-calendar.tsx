import { useEffect, useMemo, useRef } from 'preact/hooks';
import type { ActivityDay } from '#shared/contracts/activity.ts';
import { ACTIVITY_LEVELS, createLevelScale, DAYS_PER_WEEK, toWeeks } from '#domain/activity-levels.ts';
import { useI18n } from '../../app-context.ts';
import { atNoon, formatMonthName, formatShortDate } from '../../format.ts';

type Week = (ActivityDay | null)[];

/** Beschriftet werden nur Wochen, in denen ein neuer Monat beginnt. */
function monthStart(week: Week, previous: Week | undefined): Date | null {
    const firstDay = (days: Week | undefined) => days?.find((day) => day !== null);
    const [current, before] = [firstDay(week), firstDay(previous)];
    if (!current) return null;
    const date = atNoon(current[0]);
    const isNewMonth = !before || atNoon(before[0]).getMonth() !== date.getMonth();
    return isNewMonth && date.getDate() <= DAYS_PER_WEEK ? date : null;
}

export function ActivityCalendar({ days, label }: { days: readonly ActivityDay[]; label: string }) {
    const i18n = useI18n();
    const { t } = i18n;
    const weeks = useMemo(() => toWeeks(days), [days]);
    const levelOf = useMemo(() => createLevelScale(days), [days]);
    const scroller = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
    }, []); // neueste Wochen zuerst zeigen
    return (
        <>
            <div class="gh-cal-wrap" ref={scroller}>
                <div class="gh-cal">
                    <div class="gh-months" style={{ gridTemplateColumns: `repeat(${weeks.length}, var(--gh-c))` }}>
                        {weeks.map((week, index) => {
                            const month = monthStart(week, weeks[index - 1]);
                            return <span key={index}>{month && formatMonthName(month, i18n)}</span>;
                        })}
                    </div>
                    <div class="gh-grid" role="img" aria-label={label}>
                        {weeks.map((week, index) => (
                            <div class="gh-w" key={index}>
                                {week.map((day, weekday) =>
                                    day ? (
                                        <i
                                            key={weekday}
                                            class={`l${levelOf(day[1])}`}
                                            title={t('github.dayTitle', { n: day[1], date: formatShortDate(day[0], i18n) })}
                                        />
                                    ) : (
                                        <i key={weekday} class="e" />
                                    )
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <div class="gh-legend">
                <span>{t('github.less')}</span>
                {ACTIVITY_LEVELS.map((level) => (
                    <i key={level} class={`l${level}`} />
                ))}
                <span>{t('github.more')}</span>
            </div>
        </>
    );
}
