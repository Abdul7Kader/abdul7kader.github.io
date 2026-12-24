import type { ExplorableChapterId } from '#shared/contracts/chapters.ts';
import { useI18n } from '../../app-context.ts';
import type { GameResult } from '../../games/catalog.ts';
import { GameStage } from '../../games/stage/game-stage.tsx';

export function GameStep({ chapter, onDone }: { chapter: ExplorableChapterId; onDone: (result?: GameResult) => void }) {
    const { t } = useI18n();
    return (
        <>
            <GameStage chapter={chapter} onDone={onDone} />
            <div class="mg-foot">
                <button type="button" class="linkbtn" onClick={() => onDone()}>
                    {t('station.skipGame')}
                </button>
            </div>
        </>
    );
}
