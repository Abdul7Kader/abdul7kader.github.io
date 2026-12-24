import { useEffect, useRef } from 'preact/hooks';
import type { ExplorableChapterId } from '#shared/contracts/chapters.ts';
import type { Question } from '#shared/contracts/resume.ts';
import { useApp, useI18n, useProgress, useResume } from '../../app-context.ts';
import { Icon } from '../../components/icon.tsx';

const QUESTION_ID = 'quiz-question';
const LETTERS = 'ABCD';
/** Platzhalter in Fragen: Die Zahl der Länder bleibt so von selbst aktuell. */
const COUNTRIES_PLACEHOLDER = '{countries}';

interface QuizProps {
    chapter: ExplorableChapterId;
    ask: Question;
    onAnswered: () => void;
}

/** Rätselfrage über Abdul; nach der Antwort steht die Auflösung darunter. */
export function Quiz({ chapter, ask, onAnswered }: QuizProps) {
    const {
        services: { progress, sound }
    } = useApp();
    const { t } = useI18n();
    const { countries } = useResume().profile;
    const answer = useProgress().answers[chapter];
    const heading = useRef<HTMLHeadingElement>(null);
    const fill = (text: string) => text.replaceAll(COUNTRIES_PLACEHOLDER, String(countries.length));

    // Fokus auf die Frage, nicht auf Antwort A – sonst wirkt sie wie vorausgewählt.
    useEffect(() => {
        if (!answer) heading.current?.focus({ preventScroll: true });
    }, []);

    const choose = (choice: number) => {
        const right = choice === ask.right;
        progress.answer(chapter, choice, right);
        sound.play(right ? 'good' : 'click');
        onAnswered();
    };
    const optionClass = (index: number) => {
        if (!answer) return '';
        if (index === ask.right) return 'right';
        return index === answer.choice ? 'wrong' : '';
    };

    return (
        <section class={`quiz ${answer ? `answered ${answer.right ? 'ok' : 'no'}` : ''}`} aria-labelledby={QUESTION_ID}>
            <span class="kicker">
                <Icon name="help" /> {t('station.ask')}
            </span>
            <h3 id={QUESTION_ID} ref={heading} tabIndex={-1}>
                {fill(ask.question)}
            </h3>
            <div class="quiz-opts" role="group" aria-label={t('station.askOptions')}>
                {ask.options.map((option, index) => (
                    <button type="button" key={option} class={optionClass(index)} disabled={Boolean(answer)} onClick={() => choose(index)}>
                        <i aria-hidden="true">{answer && index === ask.right ? <Icon name="check" /> : LETTERS[index]}</i>
                        <span>{fill(option)}</span>
                    </button>
                ))}
            </div>
            <p class="quiz-reveal" role="status">
                {answer && (
                    <>
                        <strong>{t(answer.right ? 'station.askRight' : 'station.askWrong')}</strong> {fill(ask.reveal)}
                    </>
                )}
            </p>
        </section>
    );
}
