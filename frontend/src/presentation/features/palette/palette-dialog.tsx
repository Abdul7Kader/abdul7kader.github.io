// Suchen und springen (Strg+K oder /): Aktionen, Kapitel und alle Inhalte des Lebenslaufs.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { clamp } from '#domain/math.ts';
import { search, splitAtMatch } from '#domain/search.ts';
import { useApp, useI18n } from '../../app-context.ts';
import { Dialog } from '../../components/dialog.tsx';
import { useInitialFocus } from '../../components/use-initial-focus.ts';
import { usePaletteEntries, type PaletteEntry } from './palette-entries.ts';

const MAX_RESULTS = 14;
const LIST_ID = 'pal-list';
const optionId = (index: number) => `pal-option-${index}`;

function Highlighted({ text, query }: { text: string; query: string }) {
    const [before, match, after] = splitAtMatch(text, query);
    return (
        <>
            {before}
            {match && <mark>{match}</mark>}
            {after}
        </>
    );
}

interface EntryProps {
    entry: PaletteEntry;
    index: number;
    query: string;
    selected: boolean;
    onHover: () => void;
    onRun: () => void;
}

function Entry({ entry, index, query, selected, onHover, onRun }: EntryProps) {
    const element = useRef<HTMLLIElement>(null);
    useEffect(() => {
        if (selected) element.current?.scrollIntoView({ block: 'nearest' });
    }, [selected]);
    return (
        <li
            id={optionId(index)}
            ref={element}
            class={`pal-item ${selected ? 'sel' : ''}`}
            role="option"
            aria-selected={selected}
            onMouseMove={onHover}
            onClick={onRun}
        >
            <span class="pi-ic">{entry.symbol}</span>
            <span class="pi-t">
                <strong>
                    <Highlighted text={entry.title} query={query} />
                </strong>
                <small>{entry.subtitle}</small>
            </span>
            {entry.shortcut ? <kbd>{entry.shortcut}</kbd> : <span class="pi-k">↵</span>}
        </li>
    );
}

function Results({
    entries,
    query,
    selected,
    onSelect,
    onRun
}: {
    entries: PaletteEntry[];
    query: string;
    selected: number;
    onSelect: (index: number) => void;
    onRun: (index: number) => void;
}) {
    const { t } = useI18n();
    if (!entries.length)
        return (
            <ul id={LIST_ID}>
                <li class="pal-empty">{t('palette.empty', { q: query })}</li>
            </ul>
        );
    return (
        <ul id={LIST_ID} role="listbox" aria-label={t('palette.aria')}>
            {entries.map((entry, index) => [
                entry.group !== entries[index - 1]?.group && (
                    <li class="pal-group" role="presentation" key={`group-${index}`}>
                        {t(`palette.group.${entry.group}`)}
                    </li>
                ),
                <Entry
                    key={entry.group + entry.title + entry.subtitle}
                    entry={entry}
                    index={index}
                    query={query}
                    selected={index === selected}
                    onHover={() => onSelect(index)}
                    onRun={() => onRun(index)}
                />
            ])}
        </ul>
    );
}

export function PaletteDialog() {
    const {
        flow,
        services: { sound }
    } = useApp();
    const { t } = useI18n();
    const allEntries = usePaletteEntries();
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState(0);
    const input = useInitialFocus<HTMLInputElement>();
    const trimmed = query.trim();
    const entries = useMemo(
        () => (trimmed ? search(allEntries, trimmed, MAX_RESULTS) : allEntries.filter((entry) => entry.group !== 'content')),
        [allEntries, trimmed]
    );

    const close = () => flow.close('palette');
    const run = (index: number) => {
        const entry = entries[index];
        if (!entry) return;
        sound.play('click');
        close();
        entry.run();
    };
    const move = (step: number) => setSelected(clamp(selected + step, 0, entries.length - 1));
    const onKeyDown = (event: KeyboardEvent) => {
        const actions: Record<string, () => void> = { ArrowDown: () => move(1), ArrowUp: () => move(-1), Enter: () => run(selected) };
        const action = actions[event.key];
        if (!action) return;
        event.preventDefault();
        action();
    };

    return (
        <Dialog id="palette" label={t('palette.aria')} onBackdropClick={close}>
            <div class="palette">
                <label class="pal-input">
                    <span aria-hidden="true">🔎</span>
                    <input
                        ref={input}
                        id="pal-q"
                        type="text"
                        role="combobox"
                        autoComplete="off"
                        spellcheck={false}
                        placeholder={t('palette.placeholder')}
                        value={query}
                        aria-expanded="true"
                        aria-controls={LIST_ID}
                        aria-activedescendant={entries.length ? optionId(selected) : undefined}
                        onInput={(event) => {
                            setQuery(event.currentTarget.value);
                            setSelected(0);
                        }}
                        onKeyDown={onKeyDown}
                    />
                    <kbd>Esc</kbd>
                </label>
                <Results entries={entries} query={trimmed} selected={selected} onSelect={setSelected} onRun={run} />
                <div class="pal-foot">
                    <span>
                        <kbd>↑</kbd>
                        <kbd>↓</kbd> <span>{t('palette.select')}</span>
                    </span>
                    <span>
                        <kbd>↵</kbd> <span>{t('palette.open')}</span>
                    </span>
                    <span>
                        <kbd>M</kbd> <span>{t('palette.map')}</span> · <kbd>L</kbd> <span>{t('palette.cvShort')}</span>
                    </span>
                </div>
            </div>
        </Dialog>
    );
}
