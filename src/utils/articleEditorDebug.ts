import type { Article, AiModerationVerdict } from '../types';
import { isArticleFormDirty, shouldShowRevisionChoices } from './articleRevisionGuard';

/** Меняйте при отладке, чтобы убедиться, что подтянулся новый бандл. */
export const ARTICLE_EDITOR_DEBUG_BUILD = 'article-editor-debug-v3';

export type ArticleEditorDebugSnapshot = {
    build: string;
    roomId?: string | number;
    lastSaved: Article | null;
    lastModerationVerdict: AiModerationVerdict | null | undefined;
    formDirty: boolean;
    showRevisionChoices: boolean;
    /** Почему кнопки скрыты (кратко). */
    hint: string;
};

function explainWhyNoButtons(
    lastSaved: Article | null,
    sessionVerdict: AiModerationVerdict | null | undefined,
    formDirty: boolean,
    show: boolean
): string {
    if (show) return 'Кнопки должны быть видны в блоке AI (прокрутите сайдбар вниз).';
    if (!lastSaved?.id) return 'Нет сохранённой статьи (нажмите «AI: проверить…» или «Опубликовать» хотя бы раз).';
    const pub = lastSaved.publicationStatus ?? 'DRAFT';
    if (pub !== 'DRAFT') return `publicationStatus=${pub} — кнопки только для черновика (DRAFT).`;
    const v = lastSaved.aiModerationVerdict ?? sessionVerdict;
    if (v === 'APPROVED') return 'Вердикт APPROVED — три кнопки не показываются.';
    if (v === undefined) return 'Нет вердикта AI — сначала прогоните AI-модерацию.';
    if (formDirty && !show && v === 'APPROVED')
        return 'Форма не совпадает с lastSaved; вердикт APPROVED — модалка выхода не требуется.';
    if (formDirty && !show)
        return 'Форма изменена относительно lastSaved — сохраните (AI или черновик), чтобы состояние совпало.';
    return 'Неизвестно — см. snapshot в консоли.';
}

/** Вызовите в консоли: window.__articleEditorDebug() */
export function attachArticleEditorDebug(get: () => ArticleEditorDebugSnapshot): void {
    if (!import.meta.env.DEV) return;
    const w = window as unknown as { __articleEditorDebug?: () => ArticleEditorDebugSnapshot };
    w.__articleEditorDebug = () => {
        const snap = get();
        return snap;
    };
}

export function logArticleEditorState(
    roomId: string | number | undefined,
    lastSaved: Article | null,
    lastModeration: { verdict: AiModerationVerdict } | null,
    form: { title: string; content: string; difficulty: string; tags: string[] }
): void {
    if (!import.meta.env.DEV) return;
    const formDirty = isArticleFormDirty(lastSaved, form);
    const show = shouldShowRevisionChoices(lastSaved, lastModeration?.verdict, formDirty);
    const snap: ArticleEditorDebugSnapshot = {
        build: ARTICLE_EDITOR_DEBUG_BUILD,
        roomId,
        lastSaved,
        lastModerationVerdict: lastModeration?.verdict,
        formDirty,
        showRevisionChoices: show,
        hint: explainWhyNoButtons(lastSaved, lastModeration?.verdict, formDirty, show),
    };
    attachArticleEditorDebug(() => snap);
    console.info('[article-editor]', snap);
}
