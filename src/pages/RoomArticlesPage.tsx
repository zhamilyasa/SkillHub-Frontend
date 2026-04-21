import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
<<<<<<< HEAD
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
=======
import { useNavigate, useOutletContext } from 'react-router-dom';
>>>>>>> friend-frontend/main
import {
    Bookmark,
    Heart,
    Bot,
    Code as CodeIcon,
    Database,
    Layout as LayoutIcon,
    Cpu,
    Plus,
    Pencil,
    Trash2
} from 'lucide-react';
import { toast } from 'react-hot-toast';

import { createExcerpt } from '../utils/textUtils';
import { contentService } from '../api/contentService';
import { interactionService } from '../api/interactionService';
import { userService } from '../api/userService';
import type { Article, User, Room } from '../types';
import Loader from '../components/Loader';
import { useAuth } from '../context/AuthContext';
import styles from './RoomArticlesPage.module.css';

const RoomArticlesPage: React.FC = () => {
    const { room } = useOutletContext<{ room: Room }>();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { t } = useTranslation();
    const { isMember, user } = useAuth();
<<<<<<< HEAD
    const [publishedArticles, setPublishedArticles] = useState<Article[]>([]);
    const [draftArticles, setDraftArticles] = useState<Article[]>([]);
=======
    const [articles, setArticles] = useState<Article[]>([]);
>>>>>>> friend-frontend/main
    const [authorProfiles, setAuthorProfiles] = useState<Record<number, User>>({});
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'new' | 'popular' | 'drafts'>('all');
    const [difficulty, setDifficulty] = useState<string>('Любая');
    const [likesData, setLikesData] = useState<Record<number, number>>({});
    const [likedArticles, setLikedArticles] = useState<Record<number, boolean>>({});
    const [bookmarkedArticles, setBookmarkedArticles] = useState<Record<number, boolean>>({});

    const fetchArticles = async () => {
        if (!room) return;
        setLoading(true);
        try {
<<<<<<< HEAD
            const viewerId = user?.id;
            const [published, drafts] = await Promise.all([
                contentService.getArticlesByRoom(Number(roomId), viewerId),
                contentService.getDraftArticlesByRoom(Number(roomId)),
            ]);
            setPublishedArticles(published);
            setDraftArticles(drafts);
=======
            const data = await contentService.getArticlesByRoom(room.id);
            
            // Add likes count to each article
            const articlesWithLikes = await Promise.all(data.map(async (art) => {
                try {
                    const likes = await interactionService.countLikes('article', art.id);
                    return { ...art, likesCount: likes };
                } catch {
                    return { ...art, likesCount: 0 };
                }
            }));
            
            setArticles(articlesWithLikes as Article[]);

            // Initialize local likes and bookmarks data
            const likesMap: Record<number, number> = {};
            const likedMap: Record<number, boolean> = {};
            const bookmarkMap: Record<number, boolean> = {};

            // Fetch user bookmarks to highlight indicators
            try {
                if (user?.id) {
                    const bookmarks = await interactionService.getMyBookmarks();
                    bookmarks.forEach((b: any) => {
                        if (b.target_type === 'article') {
                            bookmarkMap[b.target_id] = true;
                        }
                    });
                }
            } catch (e) {
                console.error("Failed to fetch bookmarks for indicators", e);
            }

            articlesWithLikes.forEach(art => {
                likesMap[art.id] = (art as any).likesCount || 0;
                if (user?.id) {
                    likedMap[art.id] = localStorage.getItem(`liked_article_${user.id}_${art.id}`) === 'true';
                }
            });
            setLikesData(likesMap);
            setLikedArticles(likedMap);
            setBookmarkedArticles(bookmarkMap);
>>>>>>> friend-frontend/main

            const merged = [...published, ...drafts];
            const authorIds = Array.from(new Set(merged.map(a => a.userId)));
            const profilePromises = authorIds.map(id => userService.getUserById(id).catch(() => null));
            const profiles = await Promise.all(profilePromises);

            const profileMap: Record<number, User> = {};
            profiles.forEach(p => {
                if (p) {
                    profileMap[p.id] = p;
                }
            });
            setAuthorProfiles(profileMap);
        } catch (error) {
            console.error('Failed to fetch articles or authors:', error);
            toast.error(t('common.error'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchArticles();
<<<<<<< HEAD
        // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch when viewer changes for liked/saved flags
    }, [roomId, user?.id]);

    useEffect(() => {
        const f = searchParams.get('filter');
        if (f === 'drafts') {
            setFilter('drafts');
        }
    }, [searchParams]);

    const applyListFilter = (next: 'all' | 'new' | 'popular' | 'drafts') => {
        setFilter(next);
        if (next === 'drafts') {
            setSearchParams({ filter: 'drafts' });
        } else {
            setSearchParams({});
        }
    };

    const updatePublishedArticle = (articleId: number, patch: Partial<Article>) => {
        setPublishedArticles((prev) =>
            prev.map((a) => (a.id === articleId ? { ...a, ...patch } : a))
        );
    };

    const handleToggleSave = async (article: Article, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!user) {
            toast.error(t('common.loginRequired') || 'Войдите, чтобы сохранять статьи');
            return;
        }
        const was = Boolean(article.savedByViewer);
        updatePublishedArticle(article.id, { savedByViewer: !was });
        try {
            if (was) {
                await contentService.unsaveArticle(article.id, user.id);
            } else {
                await contentService.saveArticle(article.id, user.id);
            }
        } catch (err) {
            console.error(err);
            updatePublishedArticle(article.id, { savedByViewer: was });
            toast.error(t('common.error'));
        }
    };

    const handleToggleLike = async (article: Article, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!user) {
            toast.error(t('common.loginRequired') || 'Войдите, чтобы ставить лайки');
            return;
        }
        const was = Boolean(article.likedByViewer);
        const prevCount = article.likesCount ?? 0;
        updatePublishedArticle(article.id, {
            likedByViewer: !was,
            likesCount: Math.max(0, was ? prevCount - 1 : prevCount + 1),
        });
        try {
            if (was) {
                await contentService.unlikeArticle(article.id, user.id);
            } else {
                await contentService.likeArticle(article.id, user.id);
            }
        } catch (err) {
            console.error(err);
            updatePublishedArticle(article.id, {
                likedByViewer: was,
                likesCount: prevCount,
            });
            toast.error(t('common.error'));
        }
    };

    const handleDeleteArticle = async (article: Article, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!window.confirm(t('article.deleteConfirm'))) return;
        try {
            await contentService.deleteArticle(article.id);
            toast.success(t('article.deleted'));
            fetchArticles();
        } catch (err) {
            console.error(err);
            toast.error(t('common.error'));
        }
    };
=======
    }, [room?.id]);
>>>>>>> friend-frontend/main

    const getDifficultyClass = (diff: string) => {
        switch (diff?.toUpperCase()) {
            case 'ADVANCED': return styles.badgeSenior;
            case 'INTERMEDIATE': return styles.badgeMiddle;
            case 'BEGINNER':
            default: return styles.badgeJunior;
        }
    };

    const getBannerIcon = (id: number) => {
        const icons = [<CodeIcon key="1" />, <Database key="2" />, <LayoutIcon key="3" />, <Cpu key="4" />];
        return icons[id % icons.length];
    };

    const getBannerGradient = (id: number) => {
        const gradients = [
            'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
            'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)',
            'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
            'linear-gradient(135deg, #3b82f6 0%, #2dd4bf 100%)'
        ];
        return gradients[id % gradients.length];
    };

    const listSource = filter === 'drafts' ? draftArticles : publishedArticles;

    const filteredArticles = listSource
        .filter((article) => {
            if (difficulty !== 'Любая' && article.difficultyLevel !== difficulty) return false;
            return true;
        })
        .sort((a, b) => {
            if (filter === 'new') {
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            }
            if (filter === 'popular') {
                return (b.likesCount ?? 0) - (a.likesCount ?? 0);
            }
            return 0;
        });

    const isDraftCard = (article: Article) =>
        filter === 'drafts' || article.publicationStatus === 'DRAFT';

    if (loading) return <Loader />;

    return (
        <div className={styles.articlesContainer}>
            <header className={`${styles.pageHeader} pageHeader`}>
                <div className={styles.headerContent}>
                    <div className={styles.titleArea}>
                        <h1>{t('rooms.professionalArticles') || 'Профессиональные статьи'}</h1>
                        <p className={styles.pageSubtitle}>
                            {t('rooms.articlesSubtitle') || 'Глубокие разборы и туториалы от участников комнаты'}
                        </p>
                    </div>
<<<<<<< HEAD
                    <button
                        type="button"
                        className={styles.primaryBtn}
                        onClick={() => {
                            if (!isMember(Number(roomId))) {
                                toast.error('Вступите в комнату, чтобы написать статью');
                                return;
                            }
                            navigate(`/rooms/${roomId}/articles/create`);
                        }}
                    >
                        <Plus
                            size={18}
                            className={styles.primaryBtnIcon}
                            strokeWidth={2.25}
                            aria-hidden
                        />
                        <span>{t('article.writeNew')}</span>
                    </button>
=======
                    {!(user?.role === 'ADMIN' || user?.role === 'MODERATOR') && (
                        <button
                            className={styles.primaryBtn}
                            onClick={() => {
                                if (!isMember(room.id)) {
                                    toast.error(t('rooms.joinRequiredToArticle') || 'Вступите в комнату, чтобы написать статью');
                                    return;
                                }
                                navigate(`/rooms/${room.slug}/articles/create`);
                            }}
                        >
                            <Plus size={20} style={{ marginRight: '0.5rem' }} />
                            {t('rooms.writeArticle') || 'Написать статью'}
                        </button>
                    )}
>>>>>>> friend-frontend/main
                </div>
            </header>

            <div style={{ padding: '0 1.5rem 1.5rem' }}>
                <div
                    className={`${styles.filtersRow} filtersRow`}
                    data-testid="room-articles-filters"
                >
                    <div className={styles.filterGroup}>
                        <button
                            type="button"
                            className={`${styles.filterBtn} ${filter === 'all' ? styles.filterBtnActive : ''}`}
                            onClick={() => applyListFilter('all')}
                        >
                            Все
                        </button>
                        <button
                            type="button"
                            className={`${styles.filterBtn} ${filter === 'new' ? styles.filterBtnActive : ''}`}
                            onClick={() => applyListFilter('new')}
                        >
                            Новые
                        </button>
                        <button
                            type="button"
                            className={`${styles.filterBtn} ${filter === 'popular' ? styles.filterBtnActive : ''}`}
                            onClick={() => applyListFilter('popular')}
                        >
                            Популярные
                        </button>
                        <button
                            type="button"
                            className={`${styles.filterBtn} ${filter === 'drafts' ? styles.filterBtnActive : ''}`}
                            data-filter="drafts"
                            onClick={() => applyListFilter('drafts')}
                        >
                            Черновики
                        </button>
                    </div>
                    <div className={styles.difficultyGroup}>
                        <span className={styles.difficultyLabel}>Сложность:</span>
                        <select
                            className={styles.difficultySelect}
                            value={difficulty}
                            onChange={(e) => setDifficulty(e.target.value)}
                        >
                            <option value="Любая">Любая</option>
                            <option value="BEGINNER">{t('difficulty.beginner')}</option>
                            <option value="INTERMEDIATE">{t('difficulty.intermediate')}</option>
                            <option value="ADVANCED">{t('difficulty.advanced')}</option>
                        </select>
                    </div>
                </div>

                <div className={styles.articlesGrid}>
                    {filteredArticles.map((article) => (
                        <div key={article.id} className={styles.articleCard}>
                            <div className={styles.cardBanner}>
                                <div
                                    className={styles.bannerGradient}
                                    style={{ background: getBannerGradient(article.id) }}
                                >
                                    {getBannerIcon(article.id)}
                                </div>
                                <div className={`${styles.difficultyBadge} ${getDifficultyClass(article.difficultyLevel || 'BEGINNER')}`}>
                                    {t(`difficulty.${(article.difficultyLevel || 'BEGINNER').toLowerCase()}`)}
                                </div>
                                <div className={styles.aiScore}>
                                    <Bot size={12} className={styles.aiScoreIcon} />
                                    <span className={styles.aiScoreText}>
                                        AI: {article.aiModerationVerdict ?? '—'}
                                    </span>
                                    {article.publicationStatus === 'DRAFT' ? (
                                        <span className={styles.draftBadge}>Черновик</span>
                                    ) : null}
                                </div>
                            </div>
                            <div className={styles.cardBody}>
                                <div className={styles.authorRow}>
                                    <img
                                        src={authorProfiles[article.userId]?.avatar || `https://ui-avatars.com/api/?name=${authorProfiles[article.userId]?.firstname || 'User'}&background=random`}
                                        className={styles.authorAvatar}
                                        alt="avatar"
                                    />
                                    <span className={styles.authorName}>
                                        {authorProfiles[article.userId]
                                            ? [authorProfiles[article.userId].firstname, authorProfiles[article.userId].lastname].filter(Boolean).join(' ') || authorProfiles[article.userId].name
                                            : `Пользователь #${article.userId}`}
                                    </span>
                                    <span className={styles.separator}>•</span>
                                    <span className={styles.readTime}>
                                        {(() => {
                                            const text = article.content.replace(/<[^>]*>?/gm, '');
                                            const words = text.trim().split(/\s+/).length || 1;
                                            return Math.max(1, Math.ceil(words / 225));
                                        })()} {t('common.minRead') || 'мин чтения'}
                                    </span>
                                </div>
                                <h3
                                    className={styles.articleTitle}
                                    onClick={() => navigate(`/rooms/${room.slug}/articles/${article.id}`)}
                                >
                                    {article.title}
                                </h3>
                                <p className={styles.articlePreview}>{createExcerpt(article.content, 120)}</p>
                                <div className={styles.cardFooter}>
                                    <div className={styles.actionsGroup}>
<<<<<<< HEAD
                                        {user?.id === article.userId && (
                                            <>
                                                <button
                                                    type="button"
                                                    className={styles.actionBtn}
                                                    title={t('article.edit')}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        navigate(`/rooms/${roomId}/articles/${article.id}/edit`);
                                                    }}
                                                >
                                                    <Pencil size={16} />
                                                </button>
                                                <button
                                                    type="button"
                                                    className={styles.actionBtn}
                                                    title={t('common.delete')}
                                                    onClick={(e) => handleDeleteArticle(article, e)}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </>
                                        )}
                                        {!isDraftCard(article) ? (
                                            <>
                                                <button
                                                    type="button"
                                                    className={`${styles.actionBtn} ${styles.bookmarkBtn} ${
                                                        article.savedByViewer ? styles.bookmarkBtnSaved : ''
                                                    }`}
                                                    title={
                                                        article.savedByViewer
                                                            ? t('article.unsave') || 'Убрать из сохранённых'
                                                            : t('article.save') || 'Сохранить'
                                                    }
                                                    aria-pressed={article.savedByViewer}
                                                    onClick={(e) => handleToggleSave(article, e)}
                                                >
                                                    <Bookmark size={16} fill={article.savedByViewer ? 'currentColor' : 'none'} />
                                                </button>
                                                <button
                                                    type="button"
                                                    className={`${styles.actionBtn} ${styles.likeBtn} ${
                                                        article.likedByViewer ? styles.likeBtnLiked : ''
                                                    }`}
                                                    title={t('article.like') || 'Лайк'}
                                                    aria-pressed={article.likedByViewer}
                                                    onClick={(e) => handleToggleLike(article, e)}
                                                >
                                                    <Heart
                                                        size={16}
                                                        fill={article.likedByViewer ? 'currentColor' : 'none'}
                                                    />
                                                    <span className={styles.statValue}>{article.likesCount ?? 0}</span>
                                                </button>
                                            </>
                                        ) : null}
=======
                                        <div className={`${styles.actionIndicator} ${styles.bookmarkIndicator} ${bookmarkedArticles[article.id] ? styles.activeBookmark : ''}`}>
                                            <Bookmark size={16} fill={bookmarkedArticles[article.id] ? "currentColor" : "none"} />
                                        </div>
                                        <div className={`${styles.actionIndicator} ${styles.likeIndicator} ${likedArticles[article.id] ? styles.liked : ''}`}>
                                            <Heart 
                                                size={16} 
                                                fill={likedArticles[article.id] ? "currentColor" : "none"} 
                                            />
                                            <span className={styles.statValue}>{likesData[article.id] || 0}</span>
                                        </div>
>>>>>>> friend-frontend/main
                                    </div>
                                    <div className={styles.tagsGroup}>
                                        {article.tags?.slice(0, 3).map(tag => (
                                            <span key={tag} className={styles.tagLabel}>#{tag}</span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                {filteredArticles.length === 0 && !loading && (
                    <div className={styles.empty}>
                        <p>{t('article.noArticles') || 'В этой комнате еще нет статей. Будьте первым!'}</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default RoomArticlesPage;
