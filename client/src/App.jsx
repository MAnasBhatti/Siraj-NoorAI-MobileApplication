import { lazy, Suspense, useEffect } from "react";
import Background from "./components/Background";
import Navbar from "./components/Navbar";
import BottomNav from "./components/BottomNav";

import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";

import ProtectedRoute from "./components/Auth/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import useAuth from "./hooks/useAuth";

// Route-level code splitting: each page ships in its own chunk so the
// initial bundle stays small (the admin panel no longer loads for kids).
const Home = lazy(() => import("./pages/Home"));
const Landing = lazy(() => import("./pages/Landing"));
const Stories = lazy(() => import("./pages/Stories"));
const StoryDetails = lazy(() => import("./pages/StoryDetails"));
const Bookmarks = lazy(() => import("./pages/Bookmarks"));
const AI = lazy(() => import("./pages/AI"));
const Quiz = lazy(() => import("./pages/Quiz"));
const QuizHistory = lazy(() => import("./pages/QuizHistory"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Quran = lazy(() => import("./pages/Quran"));
const SurahDetails = lazy(() => import("./pages/SurahDetails"));
const Vocab = lazy(() => import("./pages/Vocab"));
const RecitationHistory = lazy(() => import("./pages/RecitationHistory"));
const Leaderboard = lazy(() => import("./pages/Leaderboard"));
const Parent = lazy(() => import("./pages/Parent"));
const CompleteProfileForm = lazy(() => import("./components/Auth/CompleteProfileForm"));

// Admin
const AdminLogin = lazy(() => import("./admin/AdminLogin"));
const AdminRoute = lazy(() => import("./admin/AdminRoute"));
const AdminDashboard = lazy(() => import("./admin/AdminDashboard"));
const AdminStories = lazy(() => import("./admin/AdminStories"));
const AdminStoryDetail = lazy(() => import("./admin/AdminStoryDetail"));
const AdminUsers = lazy(() => import("./admin/AdminUsers"));
const AdminUserDetail = lazy(() => import("./admin/AdminUserDetail"));
const AdminReviews = lazy(() => import("./admin/AdminReviews"));

function PageFallback() {
  return (
    <div className="flex h-[60vh] items-center justify-center">
      <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
}

function AppContent() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const isLandingPage = location.pathname === '/' && !user && !loading;
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register' || location.pathname === '/admin-login' || isLandingPage;
  const isAdminPage = location.pathname.startsWith('/admin') && location.pathname !== '/admin-login';

  if (isAdminPage) {
    return (
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/admin" element={<AdminRoute />}>
            <Route index element={<AdminDashboard />} />
            <Route path="stories" element={<AdminStories />} />
            <Route path="stories/:storyId" element={<AdminStoryDetail />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="users/:userId" element={<AdminUserDetail />} />
            <Route path="reviews" element={<AdminReviews />} />
          </Route>
        </Routes>
      </Suspense>
    );
  }

  return (
    <>
      <Background />

      <div className={`relative z-10 ${!isAuthPage ? 'pb-24' : ''}`}>
        {!isAuthPage && <Navbar />}

        <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* Protected Main Routes */}
            <Route path="/" element={
              loading ? (
                <div className="flex h-screen items-center justify-center">
                  <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : user ? (
                <ProtectedRoute><Home /></ProtectedRoute>
              ) : (
                <Landing />
              )
            } />
            <Route path="/stories" element={<ProtectedRoute><Stories /></ProtectedRoute>} />
            <Route path="/story/:id" element={<ProtectedRoute><StoryDetails /></ProtectedRoute>} />
            <Route path="/bookmarks" element={<ProtectedRoute><Bookmarks /></ProtectedRoute>} />
            <Route path="/ai/:storyId" element={<ProtectedRoute><AI /></ProtectedRoute>} />
            <Route path="/quiz" element={<ProtectedRoute><QuizHistory /></ProtectedRoute>} />
            <Route path="/quiz/:storyId" element={<ProtectedRoute><Quiz /></ProtectedRoute>} />

            {/* Quran & Vocabulary */}
            <Route path="/quran" element={<ProtectedRoute><Quran /></ProtectedRoute>} />
            <Route path="/quran/:id" element={<ProtectedRoute><SurahDetails /></ProtectedRoute>} />
            <Route path="/vocab" element={<ProtectedRoute><Vocab /></ProtectedRoute>} />
            <Route path="/recitation-history" element={<ProtectedRoute><RecitationHistory /></ProtectedRoute>} />
            <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />

            {/* Parent Dashboard */}
            <Route path="/parent" element={<ProtectedRoute><Parent /></ProtectedRoute>} />

            {/* Authentication */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/admin-login" element={<AdminLogin />} />

            {/* Protected Routes */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />

            <Route
              path="/complete-profile"
              element={
                <ProtectedRoute>
                  <div className="pt-20 px-4 pb-32">
                    <CompleteProfileForm />
                  </div>
                </ProtectedRoute>
              }
            />

            {/* Settings */}
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
          </Routes>
        </Suspense>

        {!isAuthPage && <BottomNav />}
      </div>
    </>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
