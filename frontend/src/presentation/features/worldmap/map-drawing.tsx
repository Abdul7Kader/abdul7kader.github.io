import type { Ref } from 'preact';
import { hueOf } from '#domain/random.ts';
import type { MapCountryView, MapModel } from './map-model.ts';

const DOT_RADIUS = 4.5;
const PIN = { origin: 5, home: 6, pulse: 9 };
/** Schild neben der Heimat (Karteneinheiten) */
const TAG = { offsetX: -172, offsetY: -58, width: 128, height: 22, textY: 15 };

const hueStyle = (view: MapCountryView) => ({ '--h': hueOf(view.country.n) });

function Route({ model, homeTag }: { model: MapModel; homeTag: string }) {
    const { route, home, origin, settings } = model;
    if (!route || !home || !origin) return null;
    return (
        <>
            <path class="wm-route" d={route} />
            <circle class="wm-pin origin" cx={origin.x} cy={origin.y} r={PIN.origin * settings.pinScale} />
            <g class="wm-home" transform={`translate(${home.x},${home.y}) scale(${settings.pinScale})`}>
                <circle class="pulse" r={PIN.pulse} />
                <circle r={PIN.home} />
            </g>
            {settings.homeTag && (
                <g class="wm-tag" transform={`translate(${home.x + TAG.offsetX},${home.y + TAG.offsetY})`}>
                    <rect width={TAG.width} height={TAG.height} rx={TAG.height / 2} />
                    <text x={TAG.width / 2} y={TAG.textY}>
                        {homeTag}
                    </text>
                </g>
            )}
        </>
    );
}

interface MapDrawingProps {
    model: MapModel;
    svgRef: Ref<SVGSVGElement>;
    label: string;
    homeTag: string;
    highlighted: MapCountryView | null;
    onHover: (country: MapCountryView | null, event: PointerEvent) => void;
    onPick: (country: MapCountryView | null, event: MouseEvent) => void;
}

export function MapDrawing({ model, svgRef, label, homeTag, highlighted, onHover, onPick }: MapDrawingProps) {
    // Ein Zuhörer für die ganze Karte statt einem je Land
    const countryAt = (event: Event) => {
        const name = (event.target as Element).getAttribute('data-country');
        return model.countries.find(({ country }) => country.en === name) ?? null;
    };
    const highlight = (view: MapCountryView) => (view.country.en === highlighted?.country.en ? 'hl' : '');
    return (
        <svg
            ref={svgRef}
            class="wm-svg"
            viewBox={`0 0 ${model.width} ${model.height}`}
            role="img"
            aria-label={label}
            onPointerMove={(event) => onHover(countryAt(event), event)}
            onPointerLeave={(event) => onHover(null, event)}
            onClick={(event) => onPick(countryAt(event), event)}
        >
            {model.sphere ? <path class="wm-sea" d={model.sphere} /> : <rect class="wm-sea" width={model.width} height={model.height} />}
            <g class="wm-land">
                {model.countries.map((view) => (
                    <path
                        key={view.country.en}
                        data-country={view.country.en}
                        d={view.country.d}
                        style={hueStyle(view)}
                        class={`wm-c ${view.visited ? 'v' : ''} ${view.status === 'home' ? 'home' : ''} ${highlight(view)}`}
                    />
                ))}
            </g>
            <g class="wm-labels">
                {model.labels.map(({ text, x, y, fontSize, visited }) => (
                    <text key={text} x={x} y={y.toFixed(1)} class={visited ? 'v' : ''} font-size={fontSize.toFixed(1)}>
                        {text}
                    </text>
                ))}
            </g>
            <Route model={model} homeTag={homeTag} />
            {model.countries.map(
                (view) =>
                    view.isDot &&
                    view.country.c && (
                        <circle
                            key={view.country.en}
                            class={`wm-dot ${highlight(view)}`}
                            data-country={view.country.en}
                            cx={view.country.c[0]}
                            cy={view.country.c[1]}
                            r={DOT_RADIUS}
                            style={hueStyle(view)}
                        />
                    )
            )}
        </svg>
    );
}
