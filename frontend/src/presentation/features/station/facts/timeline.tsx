export interface TimelineEntry {
    date: string;
    title: string;
    subtitle: string;
    current: boolean;
    badge?: string;
    bullets?: string[];
}

/** Zeitleiste für Ausbildung und Beruf */
export function Timeline({ entries, currentLabel }: { entries: TimelineEntry[]; currentLabel: string }) {
    return (
        <ol class="timeline">
            {entries.map(({ date, title, subtitle, current, badge, bullets }) => (
                <li key={date + title} class={current ? 'current' : ''}>
                    <span class="tl-date">
                        {date}
                        {current && (
                            <>
                                {' '}
                                <em>{currentLabel}</em>
                            </>
                        )}
                    </span>
                    <strong>{title}</strong>
                    <span class="tl-sub">{subtitle}</span>
                    {badge && <span class="noai">{badge}</span>}
                    {bullets && (
                        <ul class="tl-bullets">
                            {bullets.map((bullet) => (
                                <li key={bullet}>{bullet}</li>
                            ))}
                        </ul>
                    )}
                </li>
            ))}
        </ol>
    );
}
