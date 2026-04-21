import { getServiceClient } from './client';
import type {
    Article,
    Post,
    Comment,
    WikiEntry,
    AiModerationVerdict,
    ArticlePublicationStatus,
} from '../types';

const apiClient = getServiceClient('CONTENT');

/** На случай snake_case в JSON или пропуска полей прокси. */
function normalizeArticle(row: Article): Article {
    const r = row as unknown as Record<string, unknown>;
    const next: Article = { ...row };
    if (next.publicationStatus == null && r.publication_status != null) {
        next.publicationStatus = r.publication_status as Article['publicationStatus'];
    }
    if (next.aiModerationVerdict == null && r.ai_moderation_verdict != null) {
        next.aiModerationVerdict = r.ai_moderation_verdict as Article['aiModerationVerdict'];
    }
    if (next.aiModerationNote == null && r.ai_moderation_note != null) {
        next.aiModerationNote = r.ai_moderation_note as string | null;
    }
    const s = r.suggestPublicationChoiceOnLeave ?? r.suggest_publication_choice_on_leave;
    if (next.suggestPublicationChoiceOnLeave == null && typeof s === 'boolean') {
        next.suggestPublicationChoiceOnLeave = s;
    }
    if (next.likesCount == null && r.likes_count != null) {
        next.likesCount = Number(r.likes_count);
    }
    if (next.likedByViewer == null && r.liked_by_viewer != null) {
        next.likedByViewer = Boolean(r.liked_by_viewer);
    }
    if (next.savedByViewer == null && r.saved_by_viewer != null) {
        next.savedByViewer = Boolean(r.saved_by_viewer);
    }
    return next;
}

function viewerParams(viewerUserId?: number) {
    return viewerUserId != null ? { params: { viewerUserId } } : {};
}

/** POST/PUT статьи ждут AI-модерацию на ContentService (Groq), дольше обычного HTTP. */
const ARTICLE_AI_MODERATION_TIMEOUT_MS = 120_000;

async function syncPublicationStatusInner(
    article: Article,
    publicationStatus: ArticlePublicationStatus
): Promise<Article> {
    if (article.id == null) {
        throw new Error('Article id is required');
    }
    const response = await apiClient.put<Article>(
        `/articles/${article.id}`,
        {
            title: article.title,
            content: article.content,
            userId: article.userId,
            roomId: article.roomId,
            difficultyLevel: article.difficultyLevel ?? 'BEGINNER',
            publicationStatus,
        },
        { timeout: ARTICLE_AI_MODERATION_TIMEOUT_MS }
    );
    const out = normalizeArticle(response.data);
    if (out.publicationStatus !== publicationStatus) {
        throw new Error(
            'Publication status was not applied. Rebuild ContentService so PUT /articles/{id} accepts publicationStatus and skips AI when only status changes.'
        );
    }
    return out;
}

export const contentService = {
    // Articles
    getAllArticles: async (viewerUserId?: number): Promise<Article[]> => {
        const response = await apiClient.get<Article[]>('/articles', viewerParams(viewerUserId));
        return response.data.map(normalizeArticle);
    },
    /** Только PUBLISHED (без черновиков и удалённых). */
    getArticlesByRoom: async (roomId: number, viewerUserId?: number): Promise<Article[]> => {
        const response = await apiClient.get<Article[]>(
            `/articles/room/${roomId}`,
            viewerParams(viewerUserId)
        );
        return response.data.map(normalizeArticle);
    },
    /** Только DRAFT в комнате. */
    getDraftArticlesByRoom: async (roomId: number): Promise<Article[]> => {
        const response = await apiClient.get<Article[]>(`/articles/room/${roomId}/drafts`);
        return response.data.map(normalizeArticle);
    },
    getArticlesByUser: async (userId: number): Promise<Article[]> => {
        const response = await apiClient.get<Article[]>(`/articles/user/${userId}`);
        return response.data.map(normalizeArticle);
    },
    getArticle: async (id: number, viewerUserId?: number): Promise<Article> => {
        const response = await apiClient.get<Article>(`/articles/${id}`, viewerParams(viewerUserId));
        return normalizeArticle(response.data);
    },
    createArticle: async (article: Partial<Article>): Promise<Article> => {
        const response = await apiClient.post<Article>('/articles', article, {
            timeout: ARTICLE_AI_MODERATION_TIMEOUT_MS,
        });
        return normalizeArticle(response.data);
    },
    updateArticle: async (id: number, article: Partial<Article>): Promise<Article> => {
        const response = await apiClient.put<Article>(`/articles/${id}`, article, {
            timeout: ARTICLE_AI_MODERATION_TIMEOUT_MS,
        });
        return normalizeArticle(response.data);
    },
    deleteArticle: async (id: number): Promise<void> => {
        await apiClient.delete(`/articles/${id}`);
    },
    /**
     * Смена publicationStatus (DRAFT | PUBLISHED | DELETED) без повторного AI,
     * если текст и уровень сложности не менялись — через PUT /articles/{id}.
     */
    syncPublicationStatus: async (
        article: Article,
        publicationStatus: ArticlePublicationStatus
    ): Promise<Article> => {
        return syncPublicationStatusInner(article, publicationStatus);
    },
    /** Когда есть только id: GET, затем syncPublicationStatus. */
    updatePublicationStatus: async (
        id: number,
        publicationStatus: ArticlePublicationStatus
    ): Promise<Article> => {
        const { data } = await apiClient.get<Article>(`/articles/${id}`);
        return syncPublicationStatusInner(normalizeArticle(data), publicationStatus);
    },
    updateAIReview: async (id: number, verdict: AiModerationVerdict, note?: string): Promise<Article> => {
        const params = new URLSearchParams();
        params.append('verdict', verdict);
        if (note !== undefined && note !== '') params.append('note', note);
        const response = await apiClient.put<Article>(`/articles/${id}/ai-review?${params.toString()}`);
        return normalizeArticle(response.data);
    },

    /** Закладка опубликованной статьи (не меняет publicationStatus). */
    saveArticle: async (articleId: number, userId: number): Promise<void> => {
        await apiClient.post(`/articles/${articleId}/save`, { userId });
    },
    unsaveArticle: async (articleId: number, userId: number): Promise<void> => {
        await apiClient.delete(`/articles/${articleId}/save`, { params: { userId } });
    },
    likeArticle: async (articleId: number, userId: number): Promise<void> => {
        await apiClient.post(`/articles/${articleId}/like`, { userId });
    },
    unlikeArticle: async (articleId: number, userId: number): Promise<void> => {
        await apiClient.delete(`/articles/${articleId}/like`, { params: { userId } });
    },
    getSavedArticles: async (userId: number): Promise<Article[]> => {
        const response = await apiClient.get<Article[]>(`/articles/users/${userId}/saved`);
        return response.data.map(normalizeArticle);
    },

    // Posts & Discussions
    getPostsByRoom: async (roomId: number): Promise<Post[]> => {
        const response = await apiClient.get<Post[]>(`/posts/room/${roomId}`);
        return response.data;
    },
    getPost: async (id: number): Promise<Post> => {
        const response = await apiClient.get<Post>(`/posts/${id}`);
        return response.data;
    },
    getPostsByUser: async (userId: number): Promise<Post[]> => {
        const response = await apiClient.get<Post[]>(`/posts/user/${userId}`);
        return response.data;
    },
    createPost: async (post: Partial<Post>): Promise<Post> => {
        const response = await apiClient.post<Post>('/posts', post);
        return response.data;
    },
    updatePost: async (id: number, post: Partial<Post>): Promise<Post> => {
        const response = await apiClient.put<Post>(`/posts/${id}`, post);
        return response.data;
    },
    deletePost: async (id: number): Promise<void> => {
        await apiClient.delete(`/posts/${id}`);
    },

    // Comments
    getCommentsByPost: async (postId: number): Promise<Comment[]> => {
        const response = await apiClient.get<Comment[]>(`/comments/post/${postId}`);
        return response.data;
    },
    getCommentsByUser: async (userId: number): Promise<Comment[]> => {
        const response = await apiClient.get<Comment[]>(`/comments/user/${userId}`);
        return response.data;
    },
    createComment: async (comment: Partial<Comment>): Promise<Comment> => {
        const response = await apiClient.post<Comment>('/comments', comment);
        return response.data;
    },
    acceptComment: async (id: number): Promise<Comment> => {
        const response = await apiClient.put<Comment>(`/comments/${id}/accept`);
        return response.data;
    },
    deleteComment: async (id: number): Promise<void> => {
        await apiClient.delete(`/comments/${id}`);
    },

    // Wiki
    getWikiByRoom: async (roomId: number): Promise<WikiEntry[]> => {
        const response = await apiClient.get<WikiEntry[]>(`/wiki/room/${roomId}`);
        return response.data;
    },
    getWikiSectionsByRoom: async (roomId: number): Promise<{ id: number; roomId: number; name: string }[]> => {
        const response = await apiClient.get(`/wiki/room/${roomId}/sections`);
        return response.data;
    },
    createWikiSection: async (roomId: number, name: string): Promise<{ id: number; roomId: number; name: string }> => {
        const response = await apiClient.post(`/wiki/sections?roomId=${roomId}&name=${encodeURIComponent(name)}`);
        return response.data;
    },
    createWikiFromArticle: async (articleId: number, sectionId?: number): Promise<WikiEntry> => {
        const params = sectionId ? `?sectionId=${sectionId}` : '';
        const response = await apiClient.post<WikiEntry>(`/wiki/from-article/${articleId}${params}`);
        return response.data;
    },
};
