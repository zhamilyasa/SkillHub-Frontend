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
<<<<<<< HEAD
import AllArticlesPage from './pages/AllArticlesPage';
=======
import AdminPanelPage from './pages/AdminPanelPage';
import ModeratorPanelPage from './pages/ModeratorPanelPage';
import ChatPage from './pages/ChatPage';
>>>>>>> friend-frontend/main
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
<<<<<<< HEAD
    const { user } = useAuth();
    if (user?.selectedDirectionId) {
        return <Navigate to={`/${user.selectedDirectionId}/rooms`} replace />;
    }
    return <Navigate to="/dashboard" replace />;
=======
  const { user } = useAuth();
  if (user?.selectedDirectionSlug) {
    return <Navigate to={`/${user.selectedDirectionSlug}/rooms`} replace />;
  }
  return <Navigate to="/dashboard" replace />;
>>>>>>> friend-frontend/main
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
<<<<<<< HEAD
    return (
        <AuthProvider>
            <DismissableToaster />
            <RouterProvider router={router} />
        </AuthProvider>
    );
=======
  return (
    <Router>
      <AuthProvider>
        <Toaster 
          position="top-right" 
          reverseOrder={false} 
          toastOptions={{
            duration: 2000,
          }}
        />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/dashboard" element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          } />


          <Route path="/" element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }>
            <Route index element={<Home />} />
            <Route path="/:directionSlug/rooms" element={<RoomsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/profile/:id" element={<ProfilePage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/saved" element={<SavedArticlesPage />} />
            <Route path="/:directionSlug/wiki" element={<WikiPage />} />
            <Route path="/achievements" element={<AchievementsPage />} />
            <Route path="/admin" element={<AdminPanelPage />} />
            <Route path="/moderator" element={<ModeratorPanelPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/wiki/articles/:articleId" element={<ArticleDetailPage />} />
            <Route path="/articles/:articleId" element={<ArticleDetailPage />} />
            <Route path="/posts/:postId" element={<PostDetailPage />} />
          </Route>

          <Route path="/rooms/:roomSlug" element={
            <PrivateRoute>
              <RoomLayout />
            </PrivateRoute>
          }>
            <Route index element={<RoomDetailPage />} />
            <Route path="articles" element={<RoomArticlesPage />} />
            <Route path="articles/:articleId" element={<ArticleDetailPage />} />
            <Route path="posts/:postId" element={<PostDetailPage />} />
            <Route path="wiki" element={<RoomWikiPage />} />
            <Route path="members" element={<RoomMembersPage />} />
            <Route path="create" element={<CreatePostPage />} />
            <Route path="articles/create" element={<CreateArticlePage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </Router>
  );
>>>>>>> friend-frontend/main
}

export default App;
