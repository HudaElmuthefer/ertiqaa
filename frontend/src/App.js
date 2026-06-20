import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './contexts/AppContext';
import { Navbar, Toast } from './components/index';
import HomePage         from './pages/HomePage';
import CoursesPage      from './pages/CoursesPage';
import CourseDetailPage from './pages/CourseDetailPage';
import InstructorsPage  from './pages/InstructorsPage';
import BlogPage         from './pages/BlogPage';
import AboutPage        from './pages/AboutPage';
import LoginPage        from './pages/LoginPage';
import RegisterPage     from './pages/RegisterPage';
import StudentDashboard from './pages/StudentDashboard';
import InstructorDash   from './pages/InstructorDash';
import AdminDash        from './pages/AdminDash';
import PaymentPage      from './pages/PaymentPage';
import ContactPage      from './pages/ContactPage';
import MessagesPage     from './pages/MessagesPage';
import './index.css';

const Protected = ({ children, roles }) => {
  const { user } = useApp();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
};

// Smart redirect after login based on role
const SmartDashboard = () => {
  const { user } = useApp();
  if (!user) return <Navigate to="/login" replace />;
  if (['super_admin','admin'].includes(user.role)) return <Navigate to="/admin" replace />;
  if (user.role === 'instructor') return <Navigate to="/instructor" replace />;
  return <StudentDashboard />;
};

function AppRoutes() {
  const { user, lang } = useApp();
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/"              element={<HomePage />} />
        <Route path="/courses"       element={<CoursesPage />} />
        <Route path="/courses/:id"   element={<CourseDetailPage />} />
        <Route path="/instructors"   element={<InstructorsPage />} />
        <Route path="/blog"          element={<BlogPage />} />
        <Route path="/about"         element={<AboutPage />} />
        <Route path="/contact"       element={<ContactPage />} />
        <Route path="/login"         element={user ? <Navigate to="/dashboard" /> : <LoginPage />} />
        <Route path="/register"      element={user ? <Navigate to="/dashboard" /> : <RegisterPage />} />
        {/* Smart dashboard — redirects instructors/admins automatically */}
        <Route path="/dashboard/*"   element={<Protected roles={['student','instructor','super_admin','admin']}><SmartDashboard /></Protected>} />
        <Route path="/instructor/*"  element={<Protected roles={['instructor','super_admin','admin']}><InstructorDash /></Protected>} />
        <Route path="/admin/*"       element={<Protected roles={['super_admin','admin']}><AdminDash /></Protected>} />
        <Route path="/pay/:id"       element={<Protected roles={['student','instructor','super_admin','admin']}><PaymentPage /></Protected>} />
        <Route path="/messages"      element={<Protected roles={['student','instructor','super_admin','admin']}><MessagesPage /></Protected>} />
        <Route path="/messages/:uid" element={<Protected roles={['student','instructor','super_admin','admin']}><MessagesPage /></Protected>} />
        <Route path="*" element={
          <div style={{ minHeight:'60vh',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:16 }}>
            <div style={{ fontSize:'5rem' }}>404</div>
            <h2>{lang==='ar'?'الصفحة غير موجودة':'Page Not Found'}</h2>
            <a href="/" style={{ color:'var(--primary)',fontWeight:700 }}>{lang==='ar'?'العودة للرئيسية':'Back to Home'}</a>
          </div>
        } />
      </Routes>
      <Toast />
    </BrowserRouter>
  );
}

export default function App() {
  return <AppProvider><AppRoutes /></AppProvider>;
}
