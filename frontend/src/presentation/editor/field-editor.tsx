import { useState } from 'preact/hooks';
import type { Field } from './fields.ts';

const ROWS = { text: 2, json: 9 };
const INDENT = 4;

interface FieldEditorProps {
    field: Field;
    value: unknown;
    onChange: (value: unknown) => void;
}

/** Texte lassen sich direkt bearbeiten, Listen und Objekte als JSON. */
export function FieldEditor({ field, value, onChange }: FieldEditorProps) {
    const isText = typeof value === 'string';
    const [draft, setDraft] = useState(() => (isText ? value : JSON.stringify(value, null, INDENT)));
    const [isBroken, setBroken] = useState(false);

    const edit = (text: string) => {
        setDraft(text);
        if (isText) {
            onChange(text);
            return;
        }
        try {
            onChange(JSON.parse(text));
            setBroken(false);
        } catch {
            setBroken(true);
        }
    };
    return (
        <label>
            {field.label}
            <textarea
                class={isText ? '' : 'json'}
                rows={isText ? ROWS.text : ROWS.json}
                spellcheck={isText}
                aria-invalid={isBroken}
                value={draft}
                onInput={(event) => edit(event.currentTarget.value)}
            />
            {isBroken && <span class="error">Kein gültiges JSON – diese Änderung ist noch nicht übernommen.</span>}
        </label>
    );
}
