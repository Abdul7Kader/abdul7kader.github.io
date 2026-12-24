import { useState } from 'preact/hooks';

/** Persönlicher Link für eine Bewerbung: Begrüßung und Finale nennen dann die Firma. */
export function LinkBuilder({ siteUrl }: { siteUrl: string }) {
    const [company, setCompany] = useState('');
    const [isEnglish, setEnglish] = useState(false);
    const parameters = new URLSearchParams();
    if (company.trim()) parameters.set(isEnglish ? 'company' : 'firma', company.trim());
    if (isEnglish) parameters.set('lang', 'en');
    const query = parameters.toString();
    return (
        <section>
            <h2>Persönlicher Link für eine Bewerbung</h2>
            <label>
                Firma – erscheint in der Begrüßung und im Finale
                <input
                    type="text"
                    value={company}
                    placeholder="z. B. Musterfirma GmbH"
                    onInput={(event) => setCompany(event.currentTarget.value)}
                />
            </label>
            <label class="check">
                <input type="checkbox" checked={isEnglish} onChange={(event) => setEnglish(event.currentTarget.checked)} /> Seite auf
                Englisch öffnen
            </label>
            <output>
                {siteUrl}
                {query && `?${query}`}
            </output>
        </section>
    );
}
