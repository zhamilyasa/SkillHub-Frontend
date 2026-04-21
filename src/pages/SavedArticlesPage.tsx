import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Search, Clock, Trash2, Share2, ExternalLink } from 'lucide-react';
import { toast } from 'react-hot-toast';

import styles from './SavedArticlesPage.module.css';
import { contentService } from '../api/contentService';
import { userService } from '../api/userService';
import { useAuth } from '../context/AuthContext';
import type { Article, User } from '../types';
import { createExcerpt } from '../utils/textUtils';
import Loader from '../components/Loader';

const readMinutes = (html: string) => {
    const text = html.replace(/<[^>]*>?/gm, '');
    const words = text.trim().split(/\s+/).length || 1;
    return Math.max(1, Math.ceil(words / 225));
};

const SavedArticlesPage: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [searchTerm, setSearchTerm] = useState('');
    const [savedArticles, setSavedArticles] = useState<Article[]>([]);
    const [authors, setAuthors] = useState<Record<number, User>>({});
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        if (!user?.id) {
            setSavedArticles([]);
            setAuthors({});
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const list = await contentService.getSavedArticles(user.id);
            setSavedArticles(list);
            const ids = Array.from(new Set(list.map((a) => a.userId)));
            const profiles = await Promise.all(ids.map((id) => userService.getUserById(id).catch(() => null)));
            const map: Record<number, User> = {};
            profiles.forEach((p) => {
                if (p) map[p.id] = p;
            });
            setAuthors(map);
        } catch (e) {
            console.error(e);
            toast.error(t('common.error'));
            setSavedArticles([]);
        } finally {
            setLoading(false);
        }
    }, [user?.id, t]);

    useEffect(() => {
        void load();
    }, [load]);

    const filtered = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return savedArticles;
        return savedArticles.filter(
            (a) =>
                a.title.toLowerCase().includes(q) ||
                createExcerpt(a.content, 200).toLowerCase().includes(q) ||
                a.tags?.some((tag) => tag.toLowerCase().includes(q))
        );
    }, [savedArticles, searchTerm]);

    const handleUnsave = async (article: Article, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!user) return;
        const prev = savedArticles;
        setSavedArticles((list) => list.filter((a) => a.id !== article.id));
        try {
            await contentService.unsaveArticle(article.id, user.id);
            toast.success(t('article.removedFromSaved') || 'Убрано из сохранённых');
        } catch (err) {
            console.error(err);
            setSavedArticles(prev);
            toast.error(t('common.error'));
        }
    };

    if (!user) {
        return (
            <div className={styles.container}>
                <div className={`${styles.emptyState} savedArticlesEmptyState`}>
                    <Bookmark size={48} className={styles.emptyIcon} />
                    <h3>{t('common.loginRequired') || 'Войдите в аккаунт'}</h3>
                    <p>Сохранённые статьи доступны после входа.</p>
                </div>
            </div>
        );
    }

    if (loading) {
        return <Loader />;
    }

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div className={styles.headerTitle}>
                    <h1>{t('nav.saved') || 'Сохраненные статьи'}</h1>
                    <p>
                        {savedArticles.length}{' '}
                        {savedArticles.length === 1 ? 'материал' : 'материалов'} в закладках
                    </p>
                </div>
                <div className={styles.searchBox}>
                    <Search size={18} className={styles.searchIcon} />
                    <input
                        type="text"
                        placeholder="Поиск по сохраненным..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </header>

            <div className={styles.articlesList}>
                {savedArticles.length > 0 && filtered.length === 0 && (
                    <p className={styles.noSearchResults}>Ничего не найдено по запросу.</p>
                )}
                {filtered.map((article) => {
                    const author = authors[article.userId];
                    const authorLabel = author
                        ? [author.firstname, author.lastname].filter(Boolean).join(' ') || author.name
                        : `Пользователь #${article.userId}`;
                    return (
                        <div key={article.id} className={styles.articleCard}>
                            <div className={styles.cardMain}>
                                <div className={styles.cardHeader}>
                                    {article.tags?.[0] ? (
                                        <span className={styles.categoryBadge}>#{article.tags[0]}</span>
                                    ) : (
                                        <span className={styles.categoryBadge}>Статья</span>
                                    )}
                                    <div className={styles.savedMeta}>
                                        <Clock size={14} />
                                        <span>
                                            {t('common.minRead') || 'мин'}: {readMinutes(article.content)}
                                        </span>
                                    </div>
                                </div>
                                <h2 className={styles.articleTitle}>{article.title}</h2>
                                <p className={styles.articlePreview}>{createExcerpt(article.content, 180)}</p>
                                <div className={styles.cardFooter}>
                                    <span className={styles.authorName}>{authorLabel}</span>
                                    <span className={styles.separator}>•</span>
                                    <span className={styles.readTime}>
                                        Комната #{article.roomId}
                                    </span>
                                    {article.likesCount != null && article.likesCount > 0 ? (
                                        <>
                                            <span className={styles.separator}>•</span>
                                            <span className={styles.readTime}>❤️ {article.likesCount}</span>
                                        </>
                                    ) : null}
                                </div>
                            </div>
                            <div className={styles.cardActions}>
                                <button
                                    type="button"
                                    className={styles.actionBtn}
                                    title="Открыть"
                                    onClick={() => navigate(`/rooms/${article.roomId}/articles/${article.id}`)}
                                >
                                    <ExternalLink size={18} />
                                </button>
                                <button type="button" className={styles.actionBtn} title="Поделиться">
                                    <Share2 size={18} />
                                </button>
                                <button
                                    type="button"
                                    className={styles.actionBtn}
                                    title={t('article.unsave') || 'Убрать из сохранённых'}
                                    onClick={(e) => handleUnsave(article, e)}
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {savedArticles.length === 0 && (
                <div className={`${styles.emptyState} savedArticlesEmptyState`}>
                    <Bookmark size={48} className={styles.emptyIcon} />
                    <h3>У вас нет сохраненных статей</h3>
                    <p>Добавляйте опубликованные статьи в закладки со страницы комнаты — они появятся здесь.</p>
                </div>
            )}
        </div>
    );
};

export default SavedArticlesPage;
