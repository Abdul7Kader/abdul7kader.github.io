import { useI18n, useResume } from '../../../app-context.ts';
import { Icon } from '../../../components/icon.tsx';

export function LakeFacts() {
    const { t } = useI18n();
    const { hobbies, volunteer } = useResume().resume;
    return (
        <>
            <h3>{t('facts.leisure')}</h3>
            <div class="hobbies">
                {hobbies.map(({ name, icon }) => (
                    <div class="hobby" key={name}>
                        <b>
                            <Icon name={icon} />
                        </b>
                        <span>{name}</span>
                    </div>
                ))}
            </div>
            <h3>{t('facts.volunteering')}</h3>
            <div class="vol-grid">
                {volunteer.map(({ date, title, role, icon, text }) => (
                    <article class="vol" key={title}>
                        <span class="vol-ic">
                            <Icon name={icon} />
                        </span>
                        <div>
                            <span class="vol-meta">
                                {date} · {role}
                            </span>
                            <strong>{title}</strong>
                            <p>{text}</p>
                        </div>
                    </article>
                ))}
            </div>
        </>
    );
}
