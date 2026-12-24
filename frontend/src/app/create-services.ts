// Verdrahtung: Hier – und nur hier – bekommt jede Schnittstelle ihre Umsetzung.
import { createActivityService } from '#application/activity-service.ts';
import { createContactService } from '#application/contact-service.ts';
import { createDialogService } from '#application/dialogs.ts';
import { createI18n, detectLanguage } from '#application/i18n/i18n.ts';
import { createNotificationService } from '#application/notifications.ts';
import { createProgressService } from '#application/progress-service.ts';
import { createResumeService } from '#application/resume-service.ts';
import type { Services } from '#application/services.ts';
import { createSoundService } from '#application/sound-service.ts';
import { createThemeService } from '#application/theme.ts';
import { createActivityRepository } from '#infrastructure/activity-repository.ts';
import { createMapRepository, createResumeRepository } from '#infrastructure/api-client.ts';
import { createWebAudioPlayer } from '#infrastructure/audio/web-audio-player.ts';
import { createSystemTheme, readDevice, readParameter } from '#infrastructure/browser.ts';
import { createFormSubmitGateway } from '#infrastructure/formsubmit-gateway.ts';
import { createLocalSettingsStorage } from '#infrastructure/local-settings-storage.ts';
import { createPdfExporter } from '#infrastructure/pdf/pdf-exporter.ts';

export async function createServices(baseUrl: string): Promise<Services> {
    const storage = createLocalSettingsStorage();
    const resume = createResumeService(createResumeRepository(baseUrl));
    const i18n = await createI18n(detectLanguage(readParameter('lang'), storage, navigator.languages), storage, resume.prepare);
    const progress = createProgressService(readParameter('firma', 'company'));
    const currentResume = () => resume.get(i18n.get().language).resume;
    return {
        device: readDevice(),
        i18n,
        theme: createThemeService(readParameter('theme'), storage, createSystemTheme()),
        sound: createSoundService(createWebAudioPlayer(), storage),
        resume,
        progress,
        dialogs: createDialogService(),
        notifications: createNotificationService(),
        activity: createActivityService(createActivityRepository(baseUrl), () => githubLogin(currentResume().contact.github)),
        contact: createContactService(createFormSubmitGateway(), progress, () => currentResume().contact),
        maps: createMapRepository(baseUrl),
        pdf: createPdfExporter(),
        visitorName: readParameter('name')
    };
}

/** https://github.com/Name → Name */
const githubLogin = (profileUrl: string): string => profileUrl.split('/').filter(Boolean).at(-1) ?? '';
