import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { X, Brain, Bot } from 'lucide-react';
import RichTextEditor from './RichTextEditor';
import Modal from './Modal';

import { contentService } from '../api/contentService';
import { useAuth } from '../context/AuthContext';
import type { Article, AiModerationVerdict } from '../types';
import { isArticleFormDirty, isRevisionLeaveGuard } from '../utils/articleRevisionGuard';
import { logArticleEditorState } from '../utils/articleEditorDebug';
import styles from './CreateArticleModal.module.css';

interface CreateArticleModalProps {
    isOpen: boolean;
    onClose: () => void;
    roomId: number;
    onSuccess?: () => void;
}

const CreateArticleModal: React.FC<CreateArticleModalProps> = ({
    isOpen,
    onClose,
    roomId,
    onSuccess,
}) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [difficulty, setDifficulty] = useState<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>('BEGINNER');
    const [tagInput, setTagInput] = useState('');
    const [tags, setTags] = useState<string[]>([]);
    const [submitting, setSubmitting] = useState(false);
    const [lastModeration, setLastModeration] = useState<{
        verdict: AiModerationVerdict;
        note: string | null | undefined;
    } | null>(null);
    const [sessionArticleId, setSessionArticleId] = useState<number | null>(null);
    const [lastSaved, setLastSaved] = useState<Article | null>(null);
    const [revisionModalOpen, setRevisionModalOpen] = useState(false);

    useEffect(() => {
        if (!import.meta.env.DEV || !isOpen) return;
        logArticleEditorState(String(roomId), lastSaved, lastModeration, {
            title,
            content,
            difficulty,
            tags,
        });
    }, [isOpen, roomId, lastSaved, lastModeration, title, content, difficulty, tags]);

    useEffect(() => {
        if (isOpen) {
            setTitle('');
            setContent('');
            setTags([]);
            setDifficulty('BEGINNER');
            setLastModeration(null);
            setSessionArticleId(null);
            setLastSaved(null);
            setRevisionModalOpen(false);
        }
    }, [isOpen]);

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

    const buildArticlePayload = (): Partial<Article> => ({
        title,
        content,
        roomId,
        userId: user?.id,
        difficultyLevel: difficulty,
        tags,
    });

    const validateForm = (): boolean => {
        if (!title.trim() || !content.trim()) {
            toast.error(t('common.error'));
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

    const mergeEditorIntoArticle = (base: Article): Article => ({
        ...base,
        title: title.trim(),
        content,
        difficultyLevel: difficulty,
        roomId,
        userId: user?.id ?? base.userId,
        tags: [...tags],
    });

    const dismissRevisionModal = () => {
        setRevisionModalOpen(false);
    };

    const attemptClose = () => {
        const dirty = isArticleFormDirty(lastSaved, { title, content, difficulty, tags });
        if (isRevisionLeaveGuard(lastSaved, lastModeration?.verdict, dirty)) {
            setRevisionModalOpen(true);
            return;
        }
        onClose();
    };

    const handlePublish = async () => {
        if (!validateForm()) return;

        setSubmitting(true);
        try {
            const saved = await persistArticle();
            if (saved.id == null) {
                toast.error(t('common.error'));
                return;
            }
            const published = await contentService.syncPublicationStatus(saved, 'PUBLISHED');
            setLastSaved(published);
            toast.success(t('article.published'));
            if (onSuccess) onSuccess();
            onClose();
        } catch (error) {
            console.error('Failed to publish article', error);
            toast.error(t('common.error'));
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
            const verdict = (saved.aiModerationVerdict ?? 'NEEDS_REVISION') as AiModerationVerdict;
            setLastSaved({
                ...saved,
                publicationStatus: saved.publicationStatus ?? 'DRAFT',
                aiModerationVerdict: saved.aiModerationVerdict ?? verdict,
            });
            const note = saved.aiModerationNote;
            setLastModeration({ verdict, note });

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
                if (onSuccess) onSuccess();
                onClose();
            }
        } catch (error) {
            console.error('Failed AI article publish', error);
            toast.error(t('common.error'));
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
            if (onSuccess) onSuccess();
            onClose();
            navigate(`/rooms/${roomId}/articles`);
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
            if (onSuccess) onSuccess();
            onClose();
            if (updated.publicationStatus === 'DRAFT') {
                toast.success(t('article.draftSaved'));
            }
            navigate(`/rooms/${roomId}/articles?filter=drafts`);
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
            if (onSuccess) onSuccess();
            onClose();
            toast.success(t('article.deleted'));
            navigate(`/rooms/${roomId}/articles`);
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

    const handleOverlayClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) attemptClose();
    };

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

    if (!isOpen) return null;

    return (
        <>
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

            <div className={styles.modalOverlay} onClick={handleOverlayClick}>
                <div className={styles.modalContent}>
                    <nav className={styles.nav}>
                        <div className={styles.navLeft}>
                            <button type="button" className={styles.closeBtn} onClick={attemptClose}>
                                <X size={24} />
                            </button>
                            <h1 className={styles.title}>Написать профессиональную статью</h1>
                        </div>
                        <div className={styles.navRight}>
                            <span className={styles.autoSaveInfo}>{t('article.editorPersistHint')}</span>
                            <button
                                type="button"
                                className={styles.publishBtn}
                                onClick={handlePublish}
                                disabled={submitting || !title.trim() || !content.trim()}
                            >
                                {submitting ? 'Публикация...' : 'Опубликовать'}
                            </button>
                        </div>
                    </nav>

                    <main className={styles.main}>
                        <div className={styles.editorSection}>
                            <div className={styles.formArea}>
                                <div className={styles.titleFieldGroup}>
                                    <label className={styles.fieldLabel}>Заголовок статьи</label>
                                    <input
                                        type="text"
                                        className={styles.titleInput}
                                        placeholder="Например: Архитектура микросервисов на Spring Boot..."
                                        value={title}
                                        onChange={e => setTitle(e.target.value)}
                                        maxLength={120}
                                        autoFocus
                                    />
                                </div>

                                <RichTextEditor
                                    content={content}
                                    onChange={setContent}
                                    placeholder="Начните писать здесь профессиональный контент..."
                                />
                            </div>
                        </div>

                        <aside className={styles.sidebar}>
                            <div className={styles.widget}>
                                <h3 className={styles.widgetTitle}>Настройки статьи</h3>

                                <div className={styles.settingGroup}>
                                    <label className={styles.settingLabel}>Уровень сложности</label>
                                    <select
                                        className={styles.select}
                                        value={difficulty}
                                        onChange={e =>
                                            setDifficulty(e.target.value as typeof difficulty)
                                        }
                                    >
                                        <option value="BEGINNER">Junior</option>
                                        <option value="INTERMEDIATE">Middle</option>
                                        <option value="ADVANCED">Senior</option>
                                    </select>
                                </div>

                                <div className={styles.settingGroup}>
                                    <label
                                        className={styles.settingLabel}
                                        style={{ marginTop: '1.5rem' }}
                                    >
                                        Теги
                                    </label>
                                    <div className={styles.tagInputWrapper}>
                                        <input
                                            type="text"
                                            className={styles.select}
                                            placeholder="Введите тег и нажмите Enter..."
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
                                                backgroundColor: lastModeration
                                                    ? aiProgressColor
                                                    : '#4f46e5',
                                            }}
                                        />
                                    </div>
                                </div>
                                <div className={styles.aiBgIcon}>
                                    <Brain size={80} />
                                </div>
                            </div>
                        </aside>
                    </main>
                </div>
            </div>
        </>
    );
};

export default CreateArticleModal;
