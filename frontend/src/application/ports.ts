// Was die Anwendung von außen braucht. Umgesetzt in infrastructure/, zusammengesetzt in app/create-services.ts.
import type { Activity, ActivityDay, RecentCommit } from '#shared/contracts/activity.ts';
import type { MapData } from '#shared/contracts/map.ts';
import type { MapView } from '#shared/map-views.ts';
import type { Resume } from '#shared/contracts/resume.ts';
import type { Language } from '#shared/languages.ts';
import type { ContactRequest } from '#domain/contact.ts';

/** Einstellungen, die der Browser über einen Besuch hinaus behält */
export interface Settings {
    language: Language;
    theme: Theme;
    sound: boolean;
    music: boolean;
}
export type Theme = 'light' | 'dark';

export interface SettingsStorage {
    load: <K extends keyof Settings>(key: K) => Settings[K] | undefined;
    save: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
}

export interface ResumeRepository {
    load: (language: Language) => Promise<Resume>;
}
export interface MapRepository {
    load: (view: MapView) => Promise<MapData>;
}

/** Beitrags-Kalender: vollständig vom Backend oder – falls das ausfällt – nur die öffentlichen Tage der letzten Monate */
export type ActivityReport =
    | ({ source: 'backend' } & Activity)
    | {
          source: 'public-events';
          login: string;
          days: ActivityDay[];
          commits: RecentCommit[];
          total: number;
          currentStreak: number;
          best: Activity['best'];
      };

export interface ActivityRepository {
    load: (login: string) => Promise<ActivityReport | null>;
}

export interface ContactMessage extends ContactRequest {
    subject: string;
}
export interface ContactGateway {
    /** wirft einen Fehler, wenn die Nachricht nicht angenommen wurde */
    send: (message: ContactMessage, formAlias: string) => Promise<void>;
    /** Adresse für den Ausweg „E-Mail öffnen“ */
    fallbackAddress: () => string;
}

export type SoundEffect =
    | 'click'
    | 'coin'
    | 'open'
    | 'good'
    | 'bad'
    | 'pop'
    | 'whoosh'
    | 'badge'
    | 'bonus'
    | 'combo'
    | 'count'
    | 'go'
    | 'tick'
    | 'slice'
    | 'boom'
    | 'perfect'
    | 'thud'
    | 'star0'
    | 'star1'
    | 'star2'
    | 'fanfare';

export interface SoundPlayer {
    play: (effect: SoundEffect) => void;
    startMusic: () => void;
    stopMusic: () => void;
    /** Browser erlauben Ton erst nach einer Eingabe – bei der ersten aufrufen. */
    unlock: () => void;
}

export interface PdfDocumentInfo {
    title: string;
    author: string;
    subject: string;
    fileName: string;
}
export interface PdfExporter {
    /** Element als PDF herunterladen; wirft einen Fehler, wenn das nicht möglich ist */
    export: (element: HTMLElement, info: PdfDocumentInfo) => Promise<void>;
}

/** Eigenschaften des Geräts und der aufgerufenen Adresse */
export interface Device {
    hasTouch: boolean;
    prefersReducedMotion: boolean;
    /** Kurzes Rütteln, falls das Gerät es kann */
    vibrate: (milliseconds: number) => void;
}
