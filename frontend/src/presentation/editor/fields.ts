import type { Resume } from '#shared/contracts/resume.ts';

export interface Field {
    key: keyof Resume;
    label: string;
}
export interface Section {
    title: string;
    fields: readonly Field[];
}

/** Alle Felder des Lebenslaufs, sortiert nach der Stelle, an der sie auf der Seite erscheinen */
export const SECTIONS: readonly Section[] = [
    {
        title: 'Allgemein',
        fields: [
            { key: 'name', label: 'Vollständiger Name' },
            { key: 'firstName', label: 'Vorname (wird in Texten genutzt)' },
            { key: 'contactName', label: 'Name auf dem Kontakt-Knopf im Finale' },
            { key: 'title', label: 'Berufsbezeichnung' },
            { key: 'cardRole', label: 'Zeile unter dem Namen auf der Spielerkarte' },
            { key: 'cardStatus', label: 'Status auf der Spielerkarte' },
            { key: 'location', label: 'Wohnort' },
            { key: 'tagline', label: 'Kurzbeschreibung auf dem Startbildschirm' },
            { key: 'summary', label: 'Kurzprofil im Lebenslauf' },
            { key: 'availability', label: 'Verfügbarkeit (grünes Feld im Lebenslauf)' },
            { key: 'profileImage', label: 'Profilbild' },
            { key: 'finaleImage', label: 'Bild im Finale' }
        ]
    },
    {
        title: 'Kontakt und Links',
        fields: [
            { key: 'contact', label: 'Kontakt – leere Angaben werden ausgeblendet; form: FormSubmit-Kennung' },
            { key: 'links', label: 'Linkseite /links/ – leere url = „folgt“' }
        ]
    },
    {
        title: 'Spielwelt',
        fields: [
            { key: 'stations', label: 'Kapitel: Titel, Zeitraum, Stärke, Geschichte, Frage' },
            { key: 'facts', label: 'Sätze der Bewohner' },
            { key: 'traits', label: 'Eigenschaften im Projekt-Stapler' }
        ]
    },
    {
        title: 'Lebenslauf',
        fields: [
            { key: 'strengths', label: 'Stärken' },
            { key: 'experience', label: 'Berufserfahrung' },
            { key: 'education', label: 'Ausbildung' },
            { key: 'projects', label: 'Eigene Projekte' },
            { key: 'skills', label: 'Fähigkeiten' },
            { key: 'aiSkills', label: 'KI-Kompetenzen' },
            { key: 'languages', label: 'Sprachen' },
            { key: 'volunteer', label: 'Ehrenamt' },
            { key: 'hobbies', label: 'Hobbys' },
            { key: 'travels', label: 'Reisen' },
            { key: 'extras', label: 'Weitere Angaben' }
        ]
    }
];
