import { useI18n, useResume } from '../../../app-context.ts';
import { WorldMap } from '../../worldmap/world-map.tsx';

function KeyFigure({ value, label }: { value: string | number; label: string }) {
    return (
        <div class="fact">
            <b>{value}</b>
            <span>{label}</span>
        </div>
    );
}

export function ArrivalFacts() {
    const { t } = useI18n();
    const {
        resume: { travels },
        profile: { countries }
    } = useResume();
    return (
        <>
            <div class="facts">
                <KeyFigure value={travels.arrival.date} label={travels.arrival.label} />
                <KeyFigure value={countries.length} label={t('facts.countriesSeen')} />
                <KeyFigure value={travels.homeLabel} label={t('facts.home')} />
            </div>
            <h3>{t('facts.myMap')}</h3>
            <WorldMap countries={countries} />
            <h3>{t('facts.countries')}</h3>
            <div class="flags">
                {countries.map((country) => (
                    <span class="flagchip" key={country}>
                        {country}
                    </span>
                ))}
            </div>
        </>
    );
}
