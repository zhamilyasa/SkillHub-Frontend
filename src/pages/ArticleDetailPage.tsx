import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import {
    Heart,
    Bookmark,
    Share2,
    Bot,
    Clock,
    Calendar,
    FileText,
    ArrowLeft,
    Loader,
<<<<<<< HEAD
    Pencil,
    Trash2
=======
    BookOpen,
    Flag
>>>>>>> friend-frontend/main
} from 'lucide-react';
// @ts-ignore
import html2pdf from 'html2pdf.js';
import 'highlight.js/styles/atom-one-dark.css';

import { contentService } from '../api/contentService';
import { userService } from '../api/userService';
<<<<<<< HEAD
import type { Article, User } from '../types';
import { useAuth } from '../context/AuthContext';
=======
import { roomService } from '../api/roomService';
import { interactionService } from '../api/interactionService';
import { useAuth } from '../context/AuthContext';
import type { Article, User, WikiEntry, Room } from '../types';
>>>>>>> friend-frontend/main
import Button from '../components/Button';
import SectionSelectModal from '../components/wiki/SectionSelectModal';
import ReportModal from '../components/ReportModal';
import styles from './ArticleDetailPage.module.css';

const ArticleDetailPage: React.FC = () => {
    const { articleId } = useParams<{ articleId: string }>();
    const context = useOutletContext<{ room: Room } | null>();
    const roomFromContext = context?.room;
    
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { user } = useAuth();
    const articleRef = useRef<HTMLDivElement>(null);

    const isModeratorOrAdmin = user?.role === 'MODERATOR' || user?.role === 'ADMIN';

    const [article, setArticle] = useState<Article | null>(null);
    const [room, setRoom] = useState<Room | null>(roomFromContext || null);
    const [author, setAuthor] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [parsedContent, setParsedContent] = useState<string>('');
    const [headings, setHeadings] = useState<{ id: string; text: string; level: number }[]>([]);
    const [activeId, setActiveId] = useState<string>('');

    const [likes, setLikes] = useState<number>(0);
    const [isLiked, setIsLiked] = useState<boolean>(false);
    const [isBookmarked, setIsBookmarked] = useState<boolean>(false);
    const [isReported, setIsReported] = useState<boolean>(false);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);

    const [isInWiki, setIsInWiki] = useState<boolean>(false);
    const [sections, setSections] = useState<{ id: number; name: string }[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const fetchData = async () => {
        if (!articleId || !roomId) return;
        setLoading(true);
        try {
<<<<<<< HEAD
            const found = await contentService.getArticle(Number(articleId), user?.id);
            if (found.roomId !== Number(roomId)) {
                toast.error(t('article.notFound') || 'Статья не найдена');
                navigate(`/rooms/${roomId}/articles`);
                return;
=======
            // First, fetch the article itself
            const found = await contentService.getArticle(Number(articleId));
            
            if (found) {
                setArticle(found);
                
                // Then fetch or set room info
                let currentRoom: Room | null = roomFromContext || null;
                if (!currentRoom) {
                    try {
                        // Use roomId from article if slug is not available
                        currentRoom = await roomService.getRoom(found.roomId.toString()).catch(() => null);
                        if (currentRoom) setRoom(currentRoom);
                    } catch (e) {
                        console.error("Could not fetch room metadata", e);
                    }
                }

                // Metadata depends on room ID
                const effectiveRoomId = currentRoom?.id || found.roomId;

                const userProfile = await userService.getUserById(found.userId).catch(() => null);
                setAuthor(userProfile);
                
                // Extra data for wiki/sections
                checkIfInWiki(found.title, effectiveRoomId);
                try {
                    const secs = await contentService.getWikiSectionsByRoom(effectiveRoomId);
                    setSections(secs);
                } catch (e) {
                    console.error('Failed to fetch sections', e);
                }
            } else {
                toast.error('Статья не найдена');
                navigate(-1);
>>>>>>> friend-frontend/main
            }
            setArticle(found);
            const userProfile = await userService.getUserById(found.userId).catch(() => null);
            setAuthor(userProfile);
        } catch (error) {
            console.error('Failed to fetch article details:', error);
            toast.error(t('common.error'));
            navigate(`/rooms/${roomId}/articles`);
        } finally {
            setLoading(false);
        }

        try {
            const count = await interactionService.countLikes('article', Number(articleId));
            setLikes(count);

            const bookmarks = await interactionService.getMyBookmarks();
            const saved = bookmarks.some((b: any) => b.target_type === 'article' && b.target_id === Number(articleId));
            setIsBookmarked(saved);

            const localLiked = user?.id ? localStorage.getItem(`liked_article_${user.id}_${articleId}`) === 'true' : false;
            setIsLiked(localLiked);
        } catch (e) {
            console.error('Failed to fetch interaction data', e);
        }
    };

    const checkIfInWiki = async (articleTitle: string, roomId: number) => {
        try {
            const wiki = await contentService.getWikiByRoom(roomId).catch(() => []);
            const alreadyPresent = wiki.some((e: WikiEntry) => e.title === articleTitle);
            setIsInWiki(alreadyPresent);
        } catch (error) {
            console.error('Failed to check wiki status:', error);
        }
    };

    const handleLike = async () => {
        if (!articleId) return;
        try {
            if (isLiked) {
                await interactionService.removeLike('article', Number(articleId));
                setLikes(prev => Math.max(0, prev - 1));
                if (user?.id) localStorage.removeItem(`liked_article_${user.id}_${articleId}`);
                setIsLiked(false);
            } else {
                if (!article) return; // Add null check for lint
                // Pass authorId and directionId for gamification
                await interactionService.addLike(
                    'article', 
                    Number(articleId), 
                    article.userId, 
                    room?.directionId
                );
                setLikes(prev => prev + 1);
                if (user?.id) localStorage.setItem(`liked_article_${user.id}_${articleId}`, 'true');
                setIsLiked(true);
            }
        } catch (e: any) {
            if (e.response?.status === 400 && !isLiked) {
                if (user?.id) localStorage.setItem(`liked_article_${user.id}_${articleId}`, 'true');
                setIsLiked(true);
            } else if (e.response?.status === 400 && isLiked) {
                if (user?.id) localStorage.removeItem(`liked_article_${user.id}_${articleId}`);
                setIsLiked(false);
            } else {
                toast.error(t('common.error') || 'Ошибка при лайке');
            }
        }
    };

    const handleBookmark = async () => {
        if (!articleId) return;
        try {
            if (isBookmarked) {
                await interactionService.removeBookmark('article', Number(articleId));
                toast.success('Удалено из закладок');
                setIsBookmarked(false);
            } else {
                await interactionService.addBookmark(
                    'article', 
                    Number(articleId), 
                    article?.userId, 
                    room?.directionId
                );
                toast.success('Добавлено в закладки');
                setIsBookmarked(true);
            }
        } catch (e: any) {
            if (e.response?.status === 400 && !isBookmarked) {
                setIsBookmarked(true);
            } else {
                toast.error(t('common.error') || 'Ошибка при работе с закладками');
            }
        }
    };

    const handleDelete = async () => {
        if (!article || !window.confirm(t('article.deleteConfirm'))) return;
        try {
            await contentService.deleteArticle(article.id);
            toast.success(t('article.deleted'));
            navigate(`/rooms/${roomId}/articles`);
        } catch (e) {
            console.error(e);
            toast.error(t('common.error'));
        }
    };

    useEffect(() => {
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [articleId, roomId, user?.id]);

    const isPublished = article?.publicationStatus === 'PUBLISHED';

    const patchArticle = (patch: Partial<Article>) => {
        setArticle((prev) => (prev ? { ...prev, ...patch } : prev));
    };

    const handleToggleSave = async () => {
        if (!article || !user || !isPublished) return;
        const was = Boolean(article.savedByViewer);
        patchArticle({ savedByViewer: !was });
        try {
            if (was) {
                await contentService.unsaveArticle(article.id, user.id);
            } else {
                await contentService.saveArticle(article.id, user.id);
            }
        } catch (e) {
            console.error(e);
            patchArticle({ savedByViewer: was });
            toast.error(t('common.error'));
        }
    };

    const handleToggleLike = async () => {
        if (!article || !user || !isPublished) return;
        const was = Boolean(article.likedByViewer);
        const prevCount = article.likesCount ?? 0;
        patchArticle({
            likedByViewer: !was,
            likesCount: Math.max(0, was ? prevCount - 1 : prevCount + 1),
        });
        try {
            if (was) {
                await contentService.unlikeArticle(article.id, user.id);
            } else {
                await contentService.likeArticle(article.id, user.id);
            }
        } catch (e) {
            console.error(e);
            patchArticle({ likedByViewer: was, likesCount: prevCount });
            toast.error(t('common.error'));
        }
    };

    useEffect(() => {
        if (!article) return;

        const parser = new DOMParser();
        const doc = parser.parseFromString(article.content, 'text/html');
        const headingElements = doc.querySelectorAll('h1, h2, h3');
        const newHeadings: { id: string; text: string; level: number }[] = [];

        headingElements.forEach((el, index) => {
            const id = `heading-${index}`;
            el.id = id;
            newHeadings.push({
                id,
                text: el.textContent || '',
                level: parseInt(el.tagName.replace('H', ''), 10)
            });
        });

        setParsedContent(doc.body.innerHTML);
        setHeadings(newHeadings);
    }, [article]);

    useEffect(() => {
        if (headings.length === 0) return;

        const visibleHeadings = new Map<string, number>();

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        visibleHeadings.set(entry.target.id, entry.target.getBoundingClientRect().top);
                    } else {
                        visibleHeadings.delete(entry.target.id);
                    }
                });

                if (visibleHeadings.size > 0) {
                    const visibleIds = Array.from(visibleHeadings.keys());
                    const bestId = headings
                        .map(h => h.id)
                        .find(id => visibleIds.includes(id));

                    if (bestId) setActiveId(bestId || '');
                }
            },
            { rootMargin: '-100px 0px -80% 0px' }
        );

        headings.forEach((h) => {
            const el = document.getElementById(h.id);
            if (el) observer.observe(el);
        });

        return () => observer.disconnect();
    }, [headings]);

    const handleDownloadPDF = () => {
        if (!articleRef.current || !article) return;

        setDownloading(true);
        const element = articleRef.current;
        const opt = {
            margin: [15, 15] as [number, number],
            filename: `${article.title}.pdf`,
            image: { type: 'jpeg' as const, quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, logging: false },
            jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
        };

        html2pdf().set(opt).from(element).save().then(() => {
            setDownloading(false);
        }).catch((err: any) => {
            console.error('PDF generation error:', err);
            setDownloading(false);
            toast.error('Ошибка при генерации PDF');
        });
    };

    const handleConfirmWiki = async (sectionId?: number) => {
        if (!articleId) return;
        try {
            await contentService.createWikiFromArticle(Number(articleId), sectionId);
            setIsInWiki(true);
            setIsModalOpen(false);
            toast.success('Статья добавлена в базу знаний!');
        } catch (e: any) {
            toast.error('Ошибка при добавлении в вики');
        }
    };

    if (loading) {
        return (
            <div className={styles.loadingState}>
                <div className={styles.spinner}></div>
                <p>{t('common.loading') || 'Загрузка...'}</p>
            </div>
        );
    }

    if (!article) {
        return (
            <div className={styles.errorState}>
                <p>{t('article.notFound') || 'Статья не найдена'}</p>
                <button onClick={() => navigate(-1)}>{t('common.back')}</button>
            </div>
        );
    }

    return (
        <div className={styles.pageWrapper}>
            <div className={styles.container}>
                <header className={styles.header}>
                    <button className={styles.backBtn} onClick={() => navigate(-1)}>
                        <ArrowLeft size={20} />
                        {t('common.back')}
                    </button>

                    <div className={styles.headerActions}>
<<<<<<< HEAD
                        {user?.id === article.userId && (
                            <>
                                <button
                                    type="button"
                                    className={styles.actionBtn}
                                    title={t('article.edit')}
                                    onClick={() =>
                                        navigate(`/rooms/${roomId}/articles/${article.id}/edit`)
                                    }
                                >
                                    <Pencil size={18} />
                                </button>
                                <button
                                    type="button"
                                    className={styles.actionBtn}
                                    title={t('common.delete')}
                                    onClick={handleDelete}
                                >
                                    <Trash2 size={18} />
                                </button>
                            </>
                        )}
                        <button type="button" className={styles.actionBtn}><Share2 size={18} /></button>
                        {isPublished && user ? (
                            <button
                                type="button"
                                className={`${styles.actionBtn} ${article.savedByViewer ? styles.bookmarkSaved : ''}`}
                                title={
                                    article.savedByViewer
                                        ? t('article.unsave') || 'Убрать из сохранённых'
                                        : t('article.save') || 'Сохранить'
                                }
                                aria-pressed={article.savedByViewer}
                                onClick={handleToggleSave}
                            >
                                <Bookmark size={18} fill={article.savedByViewer ? 'currentColor' : 'none'} />
                            </button>
                        ) : null}
                        <button
                            type="button"
=======
                        <button className={styles.actionBtn}><Share2 size={18} /></button>
                        {user?.id !== article.userId && (
                            <button 
                                className={`${styles.actionBtn} ${isReported ? styles.reportedItem : ''}`} 
                                onClick={() => {
                                    if (!isReported) setIsReportModalOpen(true);
                                }}
                                title={isReported ? "Жалоба отправлена" : "Пожаловаться"}
                                disabled={isReported}
                            >
                                <Flag size={18} fill={isReported ? "currentColor" : "none"} />
                            </button>
                        )}
                        <button className={styles.actionBtn} onClick={handleBookmark}>
                            <Bookmark size={18} fill={isBookmarked ? "currentColor" : "none"} />
                        </button>
                        <button
>>>>>>> friend-frontend/main
                            className={styles.actionBtn}
                            onClick={handleDownloadPDF}
                            disabled={downloading}
                            title={t('common.downloadPDF') || 'Скачать PDF'}
                        >
                            {downloading ? <Loader size={18} className={styles.spinning} /> : <FileText size={18} />}
                        </button>
<<<<<<< HEAD
                        {isPublished ? (
                            <button
                                type="button"
                                className={`${styles.actionBtn} ${styles.likeBtn} ${
                                    article.likedByViewer ? styles.likeBtnLiked : ''
                                }`}
                                title={t('article.like') || 'Лайк'}
                                aria-pressed={article.likedByViewer}
                                onClick={() => {
                                    if (!user) {
                                        toast.error(t('common.loginRequired') || 'Войдите, чтобы ставить лайки');
                                        return;
                                    }
                                    void handleToggleLike();
                                }}
                            >
                                <Heart size={18} fill={article.likedByViewer ? 'currentColor' : 'none'} />
                                <span>{article.likesCount ?? 0}</span>
                            </button>
                        ) : null}
=======
                        {isModeratorOrAdmin && (
                            <button
                                className={`${styles.actionBtn} ${isInWiki ? styles.activeActionBtn : ''}`}
                                title="Добавить в Базу знаний"
                                onClick={() => !isInWiki && setIsModalOpen(true)}
                                disabled={isInWiki}
                            >
                                <BookOpen size={18} fill={isInWiki ? "currentColor" : "none"} />
                            </button>
                        )}
                        <button className={`${styles.actionBtn} ${styles.likeBtn} ${isLiked ? styles.liked : ''}`} onClick={handleLike}>
                            <Heart size={18} fill={isLiked ? "currentColor" : "none"} />
                            <span>{likes}</span>
                        </button>
>>>>>>> friend-frontend/main
                    </div>
                </header>

                <main className={styles.mainContent} ref={articleRef}>
                    <div className={styles.articleMeta}>
                        <div className={`
                            ${styles.difficultyBadge} 
                            ${article.difficultyLevel === 'ADVANCED' ? styles.badgeSenior :
                                article.difficultyLevel === 'INTERMEDIATE' ? styles.badgeMiddle :
                                    styles.badgeJunior}
                        `}>
                            {t(`difficulty.${(article.difficultyLevel || 'BEGINNER').toLowerCase()}`)}
                        </div>
                        <div className={styles.aiBadge}>
                            <Bot size={14} />
                            AI: {article.aiModerationVerdict ?? '—'}
                        </div>
                        <div className={styles.metaInfo}>
                            <Clock size={14} />
                            {(() => {
                                const text = article.content.replace(/<[^>]*>?/gm, '');
                                const words = text.trim().split(/\s+/).length;
                                const wpm = 225;
                                return Math.max(1, Math.ceil(words / wpm));
                            })()} {t('common.minRead') || 'мин чтения'}
                        </div>
                        <div className={styles.metaInfo}>
                            <Calendar size={14} />
                            {new Date(article.createdAt).toLocaleDateString()}
                        </div>
                    </div>

                    <h1 className={styles.title}>{article.title}</h1>

                    {article.aiModerationNote ? (
                        <p className={styles.moderationNote} role="status">
                            <strong>AI-модерация:</strong> {article.aiModerationNote}
                        </p>
                    ) : null}

                    <div className={styles.authorSection}>
                        <img
                            src={author?.avatar || `https://ui-avatars.com/api/?name=${author?.firstname}&background=random`}
                            alt="avatar"
                            className={styles.authorAvatar}
                        />
                        <div className={styles.authorInfo}>
                            <span className={styles.authorName}>{author?.firstname} {author?.lastname}</span>
                            <span className={styles.authorBio}>{author?.role || ''}</span>
                        </div>
                        <Button variant="secondary" className={styles.followBtn}>Подписаться</Button>
                    </div>

                    <div
                        className={styles.content}
                        dangerouslySetInnerHTML={{ __html: parsedContent || article.content }}
                    />

                    <footer className={styles.articleFooter}>
                        <div className={styles.tags}>
                            {article.tags?.map(tag => (
                                <span key={tag} className={styles.tag}>#{tag}</span>
                            ))}
                        </div>
                    </footer>
                </main>

                <aside className={styles.sidebar}>
                    {headings.length > 0 && (
                        <div className={styles.sidebarWidget}>
                            <h3 className={styles.tocTitle}>Содержание</h3>
                            <nav className={styles.toc}>
                                {headings.map(h => (
                                    <a
                                        key={h.id}
                                        href={`#${h.id}`}
                                        className={`
                                            ${h.level === 3 ? styles.tocSubitem : ''} 
                                            ${activeId === h.id ? styles.activeTocItem : ''}
                                        `}
                                        onClick={(e) => {
                                            e.preventDefault();
                                            setActiveId(h.id);
                                            const el = document.getElementById(h.id);
                                            if (el) {
                                                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                            }
                                        }}
                                        style={{ marginLeft: h.level === 3 ? '1rem' : '0' }}
                                    >
                                        {h.text}
                                    </a>
                                ))}
                            </nav>
                        </div>
                    )}

                    <div className={styles.sidebarWidget}>
                        <div className={styles.authorWidgetHeader}>
                            <Link to={`/profile/${author?.id}`}>
                                <img
                                    src={author?.avatar || `https://ui-avatars.com/api/?name=${author?.firstname}&background=random`}
                                    alt="avatar"
                                    className={styles.sidebarAvatar}
                                />
                            </Link>
                            <div>
                                <Link to={`/profile/${author?.id}`} className={styles.authorNameLink}>
                                    <h3 className={styles.sidebarAuthorName}>{author?.firstname} {author?.lastname}</h3>
                                </Link>
                                <p className={styles.authorBadge}>{author?.role || 'Автор'}</p>
                            </div>
                        </div>
                        <p className={styles.sidebarBio}>{author?.bio || ''}</p>
                        <hr className={styles.sidebarDivider} />
                        <div className={styles.authorStats}>
                            <div className={styles.statItem}>
                                <span className={styles.statValue}>{author?.stats?.points || 0}</span>
                                <span className={styles.statLabel}>{t('profile.reputation') || 'Баллы'}</span>
                            </div>
                            <div className={styles.statItem}>
                                <span className={styles.statValue}>{author?.stats?.roomsJoined || 0}</span>
                                <span className={styles.statLabel}>Комнаты</span>
                            </div>
                        </div>
                    </div>
                </aside>
            </div>

            <section className={styles.commentsSection}>
                <div className={styles.container}>
                    <div className={styles.commentsHeader}>
                        <h2>{t('article.comments') || 'Комментарии'} (0)</h2>
                    </div>

                    <div className={styles.commentInputWrapper}>
                        <textarea placeholder="Написать комментарий..." className={styles.commentArea}></textarea>
                        <div className={styles.commentActions}>
                            <Button>Отправить</Button>
                        </div>
                    </div>
                </div>
            </section>

            <SectionSelectModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onConfirm={handleConfirmWiki}
                sections={sections}
            />

            <ReportModal 
                isOpen={isReportModalOpen}
                onClose={() => setIsReportModalOpen(false)}
                targetType="article"
                targetId={Number(articleId)}
                targetAuthorId={article.userId}
                onSuccess={() => setIsReported(true)}
            />
        </div>
    );
};

export default ArticleDetailPage;
