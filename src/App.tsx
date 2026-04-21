import {
    createBrowserRouter,
    RouterProvider,
    Navigate,
    useLocation,
} from 'react-router-dom';
import { DismissableToaster } from './components/DismissableToaster';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import RoomsPage from './pages/RoomsPage';
import RoomMembersPage from './pages/RoomMembersPage';
import ProfilePage from './pages/ProfilePage';
import CommunityPage from './pages/CommunityPage';
import SettingsPage from './pages/SettingsPage';
import RoomDetailPage from './pages/RoomDetailPage';
import RoomLayout from './components/RoomLayout';
import RoomArticlesPage from './pages/RoomArticlesPage';
import RoomWikiPage from './pages/RoomWikiPage';
import SavedArticlesPage from './pages/SavedArticlesPage';
import AchievementsPage from './pages/AchievementsPage';
import WikiPage from './pages/WikiPage';
import ArticleDetailPage from './pages/ArticleDetailPage';
import PostDetailPage from './pages/PostDetailPage';
import CreatePostPage from './pages/CreatePostPage';
import CreateArticlePage from './pages/CreateArticlePage';
import AllArticlesPage from './pages/AllArticlesPage';
import { AuthProvider, useAuth } from './context/AuthContext';

const PrivateRoute = ({ children }: { children: React.ReactElement }) => {
    const { isAuthenticated, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <div>Loading...</div>;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return children;
};

const Home = () => {
    const { user } = useAuth();
    if (user?.selectedDirectionId) {
        return <Navigate to={`/${user.selectedDirectionId}/rooms`} replace />;
    }
    return <Navigate to="/dashboard" replace />;
};

const router = createBrowserRouter([
    { path: '/login', element: <Login /> },
    { path: '/register', element: <Register /> },
    {
        path: '/dashboard',
        element: (
            <PrivateRoute>
                <Dashboard />
            </PrivateRoute>
        ),
    },
    {
        path: '/',
        element: (
            <PrivateRoute>
                <Layout />
            </PrivateRoute>
        ),
        children: [
            { index: true, element: <Home /> },
            { path: ':directionId/rooms', element: <RoomsPage /> },
            { path: 'profile', element: <ProfilePage /> },
            { path: 'profile/:id', element: <ProfilePage /> },
            { path: 'community', element: <CommunityPage /> },
            { path: 'settings', element: <SettingsPage /> },
            { path: 'saved', element: <SavedArticlesPage /> },
            { path: 'articles/all', element: <AllArticlesPage /> },
            { path: 'wiki', element: <WikiPage /> },
            { path: 'achievements', element: <AchievementsPage /> },
        ],
    },
    {
        path: 'rooms/:roomId',
        element: (
            <PrivateRoute>
                <RoomLayout />
            </PrivateRoute>
        ),
        children: [
            { index: true, element: <RoomDetailPage /> },
            { path: 'articles', element: <RoomArticlesPage /> },
            { path: 'articles/:articleId', element: <ArticleDetailPage /> },
            { path: 'posts/:postId', element: <PostDetailPage /> },
            { path: 'wiki', element: <RoomWikiPage /> },
            { path: 'members', element: <RoomMembersPage /> },
            { path: 'create', element: <CreatePostPage /> },
            { path: 'articles/create', element: <CreateArticlePage /> },
            { path: 'articles/:articleId/edit', element: <CreateArticlePage /> },
        ],
    },
]);

function App() {
    return (
        <AuthProvider>
            <DismissableToaster />
            <RouterProvider router={router} />
        </AuthProvider>
    );
}

export default App;
