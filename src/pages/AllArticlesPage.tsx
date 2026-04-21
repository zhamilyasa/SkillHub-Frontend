import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { FileText, Pencil, Trash2, Bot } from 'lucide-react';
import { contentService } from '../api/contentService';
import { userService } from '../api/userService';
import type { Article, User } from '../types';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import { createExcerpt } from '../utils/textUtils';
import styles from './AllArticlesPage.module.css';

const AllArticlesPage: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [articles, setArticles] = useState<Article[]>([]);
    const [authors, setAuthors] = useState<Record<number, User>>({});
    const [loading, setLoading] = useState(true);

    const load = async () => {
        setLoading(true);
        try {
            const data = await contentService.getAllArticles(user?.id);
            setArticles(data);
            const ids = Array.from(new Set(data.map((a) => a.userId)));
            const profiles = await Promise.all(ids.map((id) => userService.getUserById(id).catch(() => null)));
            const map: Record<number, User> = {};
            profiles.forEach((p) => {
                if (p) map[p.id] = p;
            });
            setAuthors(map);
        } catch (e) {
            console.error(e);
            toast.error(t('common.error'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    const handleDelete = async (article: Article) => {
        if (!window.confirm(t('article.deleteConfirm'))) return;
        try {
            await contentService.deleteArticle(article.id);
            toast.success(t('article.deleted'));
            setArticles((prev) => prev.filter((a) => a.id !== article.id));
        } catch (e) {
            console.error(e);
            toast.error(t('common.error'));
        }
    };

    if (loading) return <Loader />;

    return (
        <div className={styles.wrap}>
            <header className={styles.header}>
                <div className={styles.titleRow}>
                    <FileText size={28} className={styles.titleIcon} />
                    <div>
                        <h1 className={styles.title}>{t('article.allTitle')}</h1>
                        <p className={styles.sub}>{t('article.allSubtitle')}</p>
                    </div>
                </div>
            </header>

            <div className={styles.list}>
                {articles.length === 0 ? (
                    <p className={styles.empty}>{t('article.noArticles')}</p>
                ) : (
                    articles.map((article) => {
                        const author = authors[article.userId];
                        const isOwner = user?.id === article.userId;
                        return (
                            <article key={article.id} className={styles.card}>
                                <div className={styles.cardMain}>
                                    <button
                                        type="button"
                                        className={styles.articleLink}
                                        onClick={() => navigate(`/rooms/${article.roomId}/articles/${article.id}`)}
                                    >
                                        {article.title}
                                    </button>
                                    <p className={styles.preview}>{createExcerpt(article.content, 160)}</p>
                                    <div className={styles.meta}>
                                        <span>
                                            {author
                                                ? [author.firstname, author.lastname].filter(Boolean).join(' ') ||
                                                  author.name
                                                : `User #${article.userId}`}
                                        </span>
                                        <span>·</span>
                                        <span>
                                            {t('article.roomLabel')} {article.roomId}
                                        </span>
                                        <span>·</span>
                                        <span className={styles.ai}>
                                            <Bot size={14} /> {article.aiModerationVerdict ?? '—'}
                                        </span>
                                        <span>·</span>
                                        <span title={t('article.likes') || 'Лайки'}>
                                            ❤️ {article.likesCount ?? 0}
                                        </span>
                                    </div>
                                </div>
                                {isOwner && (
                                    <div className={styles.actions}>
                                        <button
                                            type="button"
                                            className={styles.iconBtn}
                                            title={t('article.edit')}
                                            onClick={() =>
                                                navigate(`/rooms/${article.roomId}/articles/${article.id}/edit`)
                                            }
                                        >
                                            <Pencil size={18} />
                                        </button>
                                        <button
                                            type="button"
                                            className={`${styles.iconBtn} ${styles.danger}`}
                                            title={t('common.delete')}
                                            onClick={() => handleDelete(article)}
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                )}
                            </article>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default AllArticlesPage;
