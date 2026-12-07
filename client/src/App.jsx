import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ChatWidget from './components/ChatWidget';
import { useLanguage } from './context/LanguageContext';

const Home = lazy(() => import('./pages/Home'));
const Schemes = lazy(() => import('./pages/Schemes'));
const SchemeDetail = lazy(() => import('./pages/SchemeDetail'));
const Eligibility = lazy(() => import('./pages/Eligibility'));
const AdminSchemes = lazy(() => import('./pages/AdminSchemes'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Assistant = lazy(() => import('./pages/Assistant'));

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <AuthProvider>
          <div className="min-h-screen flex flex-col bg-[#F5F7F2]">
            <Navbar />
            <main className="flex-1">
              <Suspense fallback={<RouteLoading />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/schemes" element={<Schemes />} />
                  <Route path="/schemes/:id" element={<SchemeDetail />} />
                  <Route path="/eligibility" element={<Eligibility />} />
                  <Route path="/assistant" element={<Assistant />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/login" element={<AuthPage mode="login" />} />
                  <Route path="/register" element={<AuthPage mode="register" />} />
                  <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/schemes" element={<AdminSchemes />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
            <ChatWidget />
          </div>
        </AuthProvider>
      </BrowserRouter>
    </LanguageProvider>
  );
}

function RouteLoading() {
  const { t } = useLanguage();
  return <div className="portal-container py-20 text-center text-slate-500">{t.authLoading}</div>;
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  if (loading) return <div className="portal-container py-20 text-center text-slate-500">{t.authLoading}</div>;
  return user ? children : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

function NotFound() {
  const { t } = useLanguage();

  return (
    <div className="page-enter mx-auto flex min-h-[55vh] max-w-3xl items-center justify-center px-4 py-12">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-900/5 sm:p-12">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-amber-600">404</p>
        <h1 className="mt-3 text-3xl font-extrabold text-[#12345A]">{t.pageNotFoundTitle}</h1>
        <p className="mt-3 text-slate-600">{t.pageNotFoundDescription}</p>
        <Link
          to="/"
          className="portal-button mt-7"
        >
          {t.returnHome}
        </Link>
      </div>
    </div>
  );
}
