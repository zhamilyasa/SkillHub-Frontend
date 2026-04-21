<<<<<<< HEAD
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useBlocker } from 'react-router-dom';
=======
import React, { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
>>>>>>> friend-frontend/main
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { X, Brain, Bot } from 'lucide-react';
import RichTextEditor from '../components/RichTextEditor';
import Modal from '../components/Modal';

import { contentService } from '../api/contentService';
import { useAuth } from '../context/AuthContext';
<<<<<<< HEAD
import type { Article, AiModerationVerdict } from '../types';
import { isArticleFormDirty, isRevisionLeaveGuard } from '../utils/articleRevisionGuard';
import { logArticleEditorState } from '../utils/articleEditorDebug';
import Loader from '../components/Loader';
import styles from './CreatePostPage.module.css';

const CreateArticlePage: React.FC = () => {
    const { roomId, articleId } = useParams<{ roomId: string; articleId?: string }>();
=======
import type { Room } from '../types';
import styles from './CreatePostPage.module.css';

const CreateArticlePage: React.FC = () => {
    const { room } = useOutletContext<{ room: Room }>();
>>>>>>> friend-frontend/main
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { user } = useAuth();

    const isEditMode = Boolean(articleId);
    const [bootLoading, setBootLoading] = useState(isEditMode);

    const [submitting, setSubmitting] = useState(false);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [difficulty, setDifficulty] = useState<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>('BEGINNER');
    const [tagInput, setTagInput] = useState('');
    const [tags, setTags] = useState<string[]>([]);
    const [lastModeration, setLastModeration] = useState<{
        verdict: AiModerationVerdict;
        note: string | null | undefined;
    } | null>(null);

    const [lastSaved, setLastSaved] = useState<Article | null>(null);
    const [revisionModalOpen, setRevisionModalOpen] = useState(false);

    const lastSavedRef = useRef<Article | null>(null);
    const lastModerationVerdictRef = useRef<AiModerationVerdict | undefined>(undefined);
    const editorFormRef = useRef({
        title: '',
        content: '',
        difficulty: 'BEGINNER' as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED',
        tags: [] as string[],
    });
    lastSavedRef.current = lastSaved;
    lastModerationVerdictRef.current = lastModeration?.verdict;
    editorFormRef.current = { title, content, difficulty, tags };

    const [sessionArticleId, setSessionArticleId] = useState<number | null>(null);

    const blocker = useBlocker(({ currentLocation, nextLocation }) => {
        const a = lastSavedRef.current;
        const dirty = isArticleFormDirty(a, editorFormRef.current);
        const block = isRevisionLeaveGuard(a, lastModerationVerdictRef.current, dirty);
        return block && currentLocation.pathname !== nextLocation.pathname;
    });

    useEffect(() => {
        if (blocker.state === 'blocked') {
            setRevisionModalOpen(true);
        }
    }, [blocker.state]);

    useEffect(() => {
        logArticleEditorState(roomId, lastSaved, lastModeration, {
            title,
            content,
            difficulty,
            tags,
        });
    }, [roomId, lastSaved, lastModeration, title, content, difficulty, tags]);

    useEffect(() => {
        const onBeforeUnload = (e: BeforeUnloadEvent) => {
            const dirty = isArticleFormDirty(lastSavedRef.current, editorFormRef.current);
            if (isRevisionLeaveGuard(lastSavedRef.current, lastModerationVerdictRef.current, dirty)) {
                e.preventDefault();
            }
        };
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
    }, []);

    const mergeEditorIntoArticle = (base: Article): Article => ({
        ...base,
        title: title.trim(),
        content,
        difficultyLevel: difficulty,
        roomId: Number(roomId),
        userId: user?.id ?? base.userId,
        tags: [...tags],
    });

    const dismissRevisionModal = () => {
        setRevisionModalOpen(false);
        if (blocker.state === 'blocked') {
            blocker.reset();
        }
    };

    const handleAddTag = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && tagInput.trim()) {
            e.preventDefault();
            if (!tags.includes(tagInput.trim())) {
                setTags([...tags, tagInput.trim()]);
            }
            setTagInput('');
        }
    };

    const removeTag = (tagToRemove: string) => {
        setTags(tags.filter(t => t !== tagToRemove));
    };

<<<<<<< HEAD
    useEffect(() => {
        if (!isEditMode || !articleId || !roomId) {
            setBootLoading(false);
=======
    const handlePublish = async () => {
        if (!title.trim() || !content.trim() || !room) {
            toast.error(t('common.error') || 'Заполните заголовок и содержание');
>>>>>>> friend-frontend/main
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const a = await contentService.getArticle(Number(articleId));
                if (cancelled) return;
                if (a.roomId !== Number(roomId)) {
                    toast.error(t('common.error'));
                    navigate(`/rooms/${roomId}/articles`);
                    return;
                }
                setTitle(a.title);
                setContent(a.content);
                setDifficulty(
                    (a.difficultyLevel as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED') || 'BEGINNER'
                );
                setTags(a.tags ?? []);
                setSessionArticleId(a.id);
                setLastSaved(a);
            } catch (e) {
                console.error(e);
                toast.error(t('article.notFound') || 'Статья не найдена');
                navigate(`/rooms/${roomId}/articles`);
            } finally {
                if (!cancelled) setBootLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [isEditMode, articleId, roomId, navigate, t]);

    const buildArticlePayload = (): Partial<Article> => ({
        title,
        content,
        roomId: Number(roomId),
        userId: user?.id,
        difficultyLevel: difficulty,
        tags,
    });

    const validateForm = (): boolean => {
        if (!title.trim() || !content.trim() || !roomId) {
            toast.error(t('common.error') || 'Заполните заголовок и содержание');
            return false;
        }
        return true;
    };

    const persistArticle = async (): Promise<Article> => {
        const payload = buildArticlePayload();
        if (sessionArticleId != null) {
            return contentService.updateArticle(sessionArticleId, payload);
        }
        const created = await contentService.createArticle(payload);
        if (created.id != null) {
            setSessionArticleId(created.id);
        }
        return created;
    };

    const tryCloseEditor = () => {
        const dirty = isArticleFormDirty(lastSaved, { title, content, difficulty, tags });
        if (isRevisionLeaveGuard(lastSaved, lastModeration?.verdict, dirty)) {
            setRevisionModalOpen(true);
            return;
        }
        navigate(-1);
    };

    const handlePublish = async () => {
        if (!validateForm()) return;

        setSubmitting(true);
        try {
<<<<<<< HEAD
            const saved = await persistArticle();
            if (saved.id == null) {
                toast.error(t('common.error') || 'Ошибка при публикации статьи');
                return;
            }
            const updated = await contentService.syncPublicationStatus(saved, 'PUBLISHED');
            setLastSaved(updated);
=======
            await contentService.createArticle({
                title,
                content,
                roomId: room.id,
                userId: user?.id,
                difficultyLevel: difficulty,
                tags: tags
            });
>>>>>>> friend-frontend/main
            toast.success(t('article.published') || 'Статья успешно опубликована!');
            navigate(`/rooms/${room.slug}/articles`);
        } catch (error) {
            console.error('Failed to publish article', error);
            toast.error(t('common.error') || 'Ошибка при публикации статьи');
        } finally {
            setSubmitting(false);
        }
    };

    const handleAiPublish = async () => {
        if (!validateForm()) return;

        setSubmitting(true);
        setLastModeration(null);
        try {
            const saved = await persistArticle();
            if (import.meta.env.DEV) {
                console.info('[article-editor] persistArticle() raw response', {
                    keys: Object.keys(saved as object),
                    saved,
                });
            }
            const verdict = (saved.aiModerationVerdict ?? 'NEEDS_REVISION') as AiModerationVerdict;
            setLastSaved({
                ...saved,
                publicationStatus: saved.publicationStatus ?? 'DRAFT',
                aiModerationVerdict: saved.aiModerationVerdict ?? verdict,
            });
            const note = saved.aiModerationNote;
            setLastModeration({ verdict, note });

            if (saved.id != null && !articleId) {
                navigate(`/rooms/${roomId}/articles/${saved.id}/edit`, { replace: true });
            }

            const labelKey =
                verdict === 'APPROVED'
                    ? 'article.moderationApproved'
                    : verdict === 'REJECTED'
                      ? 'article.moderationRejected'
                      : 'article.moderationRevision';
            const headline = t(labelKey);
            const detail = note?.trim() ? `\n\n${note.trim()}` : '';
            toast.success(`${headline}${detail}`.trim(), { duration: 8000 });

            if (saved.publicationStatus === 'PUBLISHED') {
                navigate(`/rooms/${roomId}/articles`);
            }
        } catch (error) {
            console.error('Failed AI article publish', error);
            toast.error(t('common.error') || 'Ошибка при публикации статьи');
        } finally {
            setSubmitting(false);
        }
    };

    const handleRevisionPublishAnyway = async () => {
        if (!lastSaved?.id) return;
        if (!validateForm()) return;
        setSubmitting(true);
        try {
            const merged = mergeEditorIntoArticle(lastSaved);
            const updated = await contentService.updateArticle(lastSaved.id, {
                title: merged.title,
                content: merged.content,
                roomId: merged.roomId,
                userId: merged.userId,
                difficultyLevel: merged.difficultyLevel,
                publicationStatus: 'PUBLISHED',
            });
            setLastSaved({ ...updated, tags: merged.tags });
            setRevisionModalOpen(false);
            if (blocker.state === 'blocked') {
                blocker.reset();
            }
            toast.success(t('article.published'));
            navigate(`/rooms/${roomId}/articles`, { replace: true });
        } catch (e) {
            console.error(e);
            toast.error(t('common.error'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleRevisionSaveDraft = async () => {
        if (!lastSaved?.id) return;
        if (!validateForm()) return;
        setSubmitting(true);
        try {
            const merged = mergeEditorIntoArticle(lastSaved);
            const updated = await contentService.updateArticle(lastSaved.id, {
                title: merged.title,
                content: merged.content,
                roomId: merged.roomId,
                userId: merged.userId,
                difficultyLevel: merged.difficultyLevel,
                publicationStatus: 'DRAFT',
            });
            const withTags = { ...updated, tags: merged.tags };
            setLastSaved(withTags);
            const verdict = (updated.aiModerationVerdict ??
                lastModeration?.verdict) as AiModerationVerdict | undefined;
            if (verdict) {
                setLastModeration({
                    verdict,
                    note: updated.aiModerationNote,
                });
            }
            setRevisionModalOpen(false);
            if (blocker.state === 'blocked') {
                blocker.reset();
            }
            if (updated.publicationStatus === 'DRAFT') {
                toast.success(t('article.draftSaved'));
            }
            navigate(`/rooms/${roomId}/articles?filter=drafts`, { replace: true });
        } catch (e) {
            console.error(e);
            toast.error(t('common.error'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleRevisionDelete = async () => {
        if (!lastSaved?.id) return;
        setSubmitting(true);
        try {
            const merged =
                title.trim() && content.trim()
                    ? mergeEditorIntoArticle(lastSaved)
                    : { ...lastSaved, tags };
            await contentService.updateArticle(lastSaved.id, {
                title: merged.title,
                content: merged.content,
                roomId: merged.roomId,
                userId: merged.userId,
                difficultyLevel: merged.difficultyLevel,
                publicationStatus: 'DELETED',
            });
            setLastSaved(null);
            setRevisionModalOpen(false);
            if (blocker.state === 'blocked') {
                blocker.reset();
            }
            toast.success(t('article.deleted'));
            navigate(`/rooms/${roomId}/articles`, { replace: true });
        } catch (e) {
            console.error(e);
            toast.error(t('common.error'));
        } finally {
            setSubmitting(false);
        }
    };

    const aiProgressPercent =
        lastModeration?.verdict === 'APPROVED'
            ? 100
            : lastModeration?.verdict === 'REJECTED'
              ? 25
              : lastModeration?.verdict === 'NEEDS_REVISION'
                ? 55
                : 0;
    const aiProgressLabel =
        lastModeration?.verdict === 'APPROVED'
            ? '100%'
            : lastModeration?.verdict === 'REJECTED'
              ? '25%'
              : lastModeration?.verdict === 'NEEDS_REVISION'
                ? '55%'
                : '--%';
    const aiProgressColor =
        lastModeration?.verdict === 'REJECTED'
            ? '#f87171'
            : lastModeration?.verdict === 'NEEDS_REVISION'
              ? '#fbbf24'
              : '#34d399';

    if (bootLoading) {
        return (
            <div className={styles.createPage}>
                <Loader />
            </div>
        );
    }

    const revisionModalFooter = (
        <>
            <button
                type="button"
                className={styles.revisionModalBtnPrimary}
                disabled={submitting}
                onClick={handleRevisionPublishAnyway}
            >
                {t('article.revisionPublishAnyway')}
            </button>
            <button
                type="button"
                className={styles.revisionModalBtnOutline}
                disabled={submitting}
                onClick={handleRevisionSaveDraft}
            >
                {t('article.revisionSaveDraft')}
            </button>
            <button
                type="button"
                className={styles.revisionModalBtnDanger}
                disabled={submitting}
                onClick={handleRevisionDelete}
            >
                {t('article.revisionDelete')}
            </button>
        </>
    );

    return (
        <div className={styles.createPage}>
            <Modal
                isOpen={revisionModalOpen}
                onClose={dismissRevisionModal}
                title={t('article.revisionModalTitle')}
                footerVariant="stack"
                closeOnBackdropClick={false}
                closeOnEscape={true}
                showCloseButton={true}
                footer={revisionModalFooter}
            >
                <p style={{ margin: 0, lineHeight: 1.5 }}>{t('article.revisionModalBody')}</p>
                <p style={{ margin: '0.75rem 0 0', fontSize: '0.9rem', opacity: 0.85 }}>
                    {t('article.revisionChoiceHint')}
                </p>
                {lastSaved?.aiModerationNote ? (
                    <p style={{ marginTop: '0.75rem', fontSize: '0.9rem', opacity: 0.85 }}>
                        {lastSaved.aiModerationNote}
                    </p>
                ) : null}
            </Modal>

            <nav className={styles.nav}>
                <div className={styles.navLeft}>
                    <button type="button" className={styles.closeBtn} onClick={tryCloseEditor}>
                        <X size={24} />
                    </button>
                    <h1 className={styles.title}>
                        {isEditMode ? t('article.edit') : t('article.writeNew')}
                    </h1>
                </div>
                <div className={styles.navRight}>
                    <span className={styles.autoSaveInfo}>{t('article.editorPersistHint')}</span>
                    <button
                        type="button"
                        className={styles.publishBtn}
                        onClick={handlePublish}
                        disabled={submitting || !title.trim() || !content.trim()}
                    >
                        {submitting ? t('common.loading') : t('common.publish') || 'Опубликовать'}
                    </button>
                </div>
            </nav>

            <main className={styles.main}>
                <div className={styles.editorSection}>
                    <div className={styles.formArea}>
                        <div className={styles.titleFieldGroup} style={{ marginBottom: '1.5rem' }}>
                            <input
                                type="text"
                                className={styles.titleInput}
                                placeholder={t('article.title') || 'Заголовок статьи...'}
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                maxLength={120}
                                autoFocus
                            />
                        </div>

                        <RichTextEditor
                            content={content}
                            onChange={setContent}
                            placeholder={
                                t('rooms.writeHere') || 'Начните писать здесь профессиональный контент...'
                            }
                        />
                    </div>
                </div>

                <aside className={styles.sidebar}>
                    <div className={styles.widget}>
                        <h3 className={styles.widgetTitle}>{t('settings.title') || 'Настройки'}</h3>

                        <div className={styles.settingGroup}>
                            <label className={styles.settingLabel}>
                                {t('article.difficulty') || 'Уровень сложности'}
                            </label>
                            <select
                                className={styles.select}
                                value={difficulty}
                                onChange={e => setDifficulty(e.target.value as typeof difficulty)}
                            >
                                <option value="BEGINNER">{t('difficulty.beginner') || 'Junior'}</option>
                                <option value="INTERMEDIATE">
                                    {t('difficulty.intermediate') || 'Middle'}
                                </option>
                                <option value="ADVANCED">{t('difficulty.advanced') || 'Senior'}</option>
                            </select>
                        </div>

                        <div className={styles.settingGroup} style={{ marginTop: '1.5rem' }}>
                            <label className={styles.settingLabel}>{t('tags.title') || 'Теги'}</label>
                            <div className={styles.tagInputWrapper}>
                                <input
                                    type="text"
                                    className={styles.select}
                                    placeholder={t('tags.placeholder') || 'Введите тег...'}
                                    value={tagInput}
                                    onChange={e => setTagInput(e.target.value)}
                                    onKeyDown={handleAddTag}
                                />
                                <div className={styles.tagsCloud}>
                                    {tags.map(tag => (
                                        <span key={tag} className={styles.tag}>
                                            #{tag}
                                            <button
                                                type="button"
                                                className={styles.removeTag}
                                                onClick={() => removeTag(tag)}
                                            >
                                                <X size={12} />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className={styles.aiWidget}>
                        <div className={styles.aiHeader}>
                            <div className={styles.aiIcon}>
                                <Bot size={20} />
                            </div>
                            <span className={styles.aiTitle}>AI Инспектор</span>
                        </div>
                        <p className={styles.aiText}>{t('article.aiPublishHint')}</p>
                        <button
                            type="button"
                            className={styles.aiActionBtn}
                            onClick={handleAiPublish}
                            disabled={submitting || !title.trim() || !content.trim()}
                        >
                            {submitting ? t('article.aiPublishing') : t('article.aiPublish')}
                        </button>
                        {lastModeration && (
                            <div className={styles.aiModerationBox}>
                                <strong>{t('article.aiResultTitle')}</strong>
                                <span>
                                    {lastModeration.verdict}
                                    {lastModeration.note ? ` — ${lastModeration.note}` : ''}
                                </span>
                            </div>
                        )}
                        <div className={styles.aiProgress}>
                            <div className={styles.progressLabel}>
                                <span>{t('article.aiScoreLabel')}</span>
                                <span>{aiProgressLabel}</span>
                            </div>
                            <div className={styles.progressBar}>
                                <div
                                    className={styles.progressFill}
                                    style={{
                                        width: `${aiProgressPercent}%`,
                                        backgroundColor: lastModeration ? aiProgressColor : '#34d399',
                                    }}
                                />
                            </div>
                        </div>
                        <div className={styles.aiBgIcon}>
                            <Brain />
                        </div>
                    </div>
                </aside>
            </main>
        </div>
    );
};

export default CreateArticlePage;
