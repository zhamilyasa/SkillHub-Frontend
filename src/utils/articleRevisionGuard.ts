import type { AiModerationVerdict, Article } from '../types';

/** Вердикт из ответа API или из локальной сессии после AI (если в JSON поле не пришло). */
export function effectiveAiVerdict(
    article: Article | null,
    sessionVerdict?: AiModerationVerdict | null
): AiModerationVerdict | undefined {
    return article?.aiModerationVerdict ?? sessionVerdict ?? undefined;
}

function tagsFingerprint(tags?: string[] | null): string {
    return JSON.stringify([...(tags ?? [])].slice().sort());
}

/** Есть ли несохранённые в lastSaved правки в форме редактора. */
export function isArticleFormDirty(
    lastSaved: Article | null,
    form: { title: string; content: string; difficulty: string; tags: string[] }
): boolean {
    if (!lastSaved?.id) return false;
    const title = form.title.trim();
    return (
        lastSaved.title !== title ||
        lastSaved.content !== form.content ||
        (lastSaved.difficultyLevel ?? 'BEGINNER') !== form.difficulty ||
        tagsFingerprint(lastSaved.tags) !== tagsFingerprint(form.tags)
    );
}

/**
 * Блок выхода из редактора (черновик):
 * — NEEDS_REVISION / REJECTED: всегда спрашивать перед уходом;
 * — иначе если вердикт задан и не APPROVED: при formDirty === true;
 * — явная подсказка с бэкенда.
 * При APPROVED не блокируем (в т.ч. при правках — до следующего AI вердикт в lastSaved остаётся APPROVED).
 */
export function isRevisionLeaveGuard(
    article: Article | null,
    sessionAiVerdict?: AiModerationVerdict | null,
    formDirty?: boolean
): boolean {
    if (!article?.id) return false;
    if ((article.publicationStatus ?? 'DRAFT') !== 'DRAFT') return false;
    if (article.suggestPublicationChoiceOnLeave === true) return true;
    const verdict = effectiveAiVerdict(article, sessionAiVerdict);
    if (verdict === undefined || verdict === 'APPROVED') return false;
    if (verdict === 'NEEDS_REVISION' || verdict === 'REJECTED') return true;
    return formDirty === true;
}

export function shouldShowRevisionChoices(
    article: Article | null,
    sessionAiVerdict?: AiModerationVerdict | null,
    formDirty?: boolean
): boolean {
    return isRevisionLeaveGuard(article, sessionAiVerdict, formDirty);
}
