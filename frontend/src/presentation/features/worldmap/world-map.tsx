// Weltkarte „Ankunft & Reisen“: bereiste Länder farbig, dazu Name und Status beim Antippen oder Überfahren.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { MapData } from '#shared/contracts/map.ts';
import { MAP_VIEWS, type MapView } from '#shared/map-views.ts';
import type { TextKey } from '#application/i18n/text-keys.ts';
import { clamp } from '#domain/math.ts';
import { useApp, useI18n } from '../../app-context.ts';
import { buildMapModel, type CountryStatus, type MapCountryView } from './map-model.ts';
import { MapDrawing } from './map-drawing.tsx';
import { useMapZoom } from './use-map-zoom.ts';

const STATUS_TEXT: Record<CountryStatus, TextKey> = {
    home: 'worldmap.homeSince',
    origin: 'worldmap.origin',
    visited: 'worldmap.visited',
    other: 'worldmap.notVisited'
};
const TOOLTIP = { offsetX: 14, offsetY: 44, width: 170, margin: 4 };

interface Tooltip {
    view: MapCountryView;
    left: number;
    top: number;
    pinned: boolean;
}

function useMapData(view: MapView): MapData | null {
    const { maps } = useApp().services;
    const [data, setData] = useState<{ view: MapView; map: MapData } | null>(null);
    useEffect(() => {
        let active = true;
        maps.load(view).then(
            (map) => {
                if (active) setData({ view, map });
            },
            () => undefined
        ); // ohne Karte bleibt die Länderliste darunter
        return () => {
            active = false;
        };
    }, [view]);
    return data?.map ?? null;
}

export function WorldMap({ countries }: { countries: readonly string[] }) {
    const { device } = useApp().services;
    const { t, language } = useI18n();
    const [view, setView] = useState<MapView>('europe');
    const map = useMapData(view);
    const model = useMemo(
        () => map && buildMapModel(map, map.sphere ? 'world' : 'europe', countries, language),
        [map, countries, language]
    );
    const frame = useRef<HTMLDivElement>(null);
    const [tooltip, setTooltip] = useState<Tooltip | null>(null);
    const zoom = useMapZoom(model, device.hasTouch);
    if (!model) return null;

    const show = (country: MapCountryView, event: MouseEvent, pinned: boolean) => {
        const box = frame.current?.getBoundingClientRect();
        if (!box) return;
        setTooltip({
            view: country,
            pinned,
            left: clamp(event.clientX - box.left + TOOLTIP.offsetX, TOOLTIP.margin, box.width - TOOLTIP.width),
            top: Math.max(TOOLTIP.margin, event.clientY - box.top - TOOLTIP.offsetY)
        });
    };
    const toggle = (country: MapCountryView | null, event: MouseEvent) => {
        if (!country || (tooltip?.pinned && tooltip.view === country)) setTooltip(null);
        else show(country, event, true);
    };
    const hover = (country: MapCountryView | null, event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return;
        if (country?.visited) show(country, event, false);
        else setTooltip(null);
    };

    return (
        <div class={`wm wm-${model.sphere ? 'world' : 'europe'}`} ref={frame}>
            <div class="wm-bar">
                <span class="wm-stat">{t('worldmap.stat')}</span>
                <span class="wm-views" role="group" aria-label={t('worldmap.views')}>
                    {MAP_VIEWS.map((option) => (
                        <button
                            type="button"
                            key={option}
                            aria-pressed={option === view}
                            onClick={() => {
                                setTooltip(null);
                                setView(option);
                            }}
                        >
                            {t(`worldmap.${option}`)}
                        </button>
                    ))}
                </span>
                <span class="wm-zoom">
                    <button type="button" aria-label={t('worldmap.zoomOut')} onClick={zoom.zoomOut}>
                        −
                    </button>
                    <button type="button" aria-label={t('worldmap.zoomAllLabel')} onClick={zoom.reset}>
                        {t('worldmap.zoomAll')}
                    </button>
                    <button type="button" aria-label={t('worldmap.zoomIn')} onClick={zoom.zoomIn}>
                        +
                    </button>
                </span>
            </div>
            <div class="wm-scroll" ref={zoom.scroller}>
                <MapDrawing
                    model={model}
                    svgRef={zoom.svg}
                    label={t('worldmap.aria', { list: countries.join(', ') })}
                    homeTag={t('worldmap.homeSince')}
                    highlighted={tooltip?.view ?? null}
                    onHover={hover}
                    onPick={toggle}
                />
            </div>
            {tooltip && (
                <div class={`wm-tip ${tooltip.view.visited ? 'v' : ''}`} style={{ left: `${tooltip.left}px`, top: `${tooltip.top}px` }}>
                    <strong>{tooltip.view.name}</strong>
                    <small>{t(STATUS_TEXT[tooltip.view.status])}</small>
                </div>
            )}
            <p class="wm-hint">{t(device.hasTouch ? 'worldmap.hintTouch' : 'worldmap.hintMouse')}</p>
        </div>
    );
}
