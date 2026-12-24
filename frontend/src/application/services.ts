import type { ActivityService } from './activity-service.ts';
import type { ContactService } from './contact-service.ts';
import type { DialogService } from './dialogs.ts';
import type { I18n } from './i18n/i18n.ts';
import type { NotificationService } from './notifications.ts';
import type { Device, MapRepository, PdfExporter } from './ports.ts';
import type { ProgressService } from './progress-service.ts';
import type { ResumeService } from './resume-service.ts';
import type { SoundService } from './sound-service.ts';
import type { ThemeService } from './theme.ts';

/** Alles, womit die Oberfläche arbeitet. Sie bekommt es übergeben und kennt keine Umsetzung. */
export interface Services {
    device: Device;
    i18n: I18n;
    theme: ThemeService;
    sound: SoundService;
    resume: ResumeService;
    progress: ProgressService;
    dialogs: DialogService;
    notifications: NotificationService;
    activity: ActivityService;
    contact: ContactService;
    maps: MapRepository;
    pdf: PdfExporter;
    /** Name des Besuchers aus einem persönlichen Link (?name=…) */
    visitorName: string;
}
