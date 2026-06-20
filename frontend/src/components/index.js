import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';

// ── Navbar ─────────────────────────────────────────────────────
export function Navbar() {
  const { lang, theme, user, logout, toggleLang, toggleTheme, addToast } = useApp();
  const t = useT(lang);
  const ar = lang === 'ar';
  const nav = useNavigate();
  const loc = useLocation();

  const links = [
    ['/', t('home')],
    ['/courses', t('courses')],
    ['/instructors', t('instructors')],
    ['/blog', t('blog')],
    ['/about', t('about')],
    ['/contact', ar ? 'اتصل بنا' : 'Contact'],
  ];

  const handleLogout = () => {
    logout();
    addToast(lang === 'ar' ? 'تم تسجيل الخروج' : 'Logged out successfully');
    nav('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {loc.pathname !== '/' && (
          <button className="navbar-btn" onClick={() => window.history.back()} title={lang==='ar'?'رجوع':'Back'} style={{ fontSize:18, padding:'4px 10px' }}>←</button>
        )}
        <Link to="/" className="navbar-logo">
          <div className="navbar-logo-icon">🎓</div>
          <span>{lang === 'ar' ? 'أكاديمية ارتقاء' : 'Ertiqaa Academy'}</span>
        </Link>

        <div className="navbar-links">
          {(links||[]).map(([path, label]) => (
            <Link key={path} to={path} className={`navbar-link ${loc.pathname === path ? 'active' : ''}`}>
              {label}
            </Link>
          ))}
          {user && (
            <Link to="/dashboard" className={`navbar-link ${loc.pathname.startsWith('/dashboard') ? 'active' : ''}`}>
              {t('myDashboard')}
            </Link>
          )}
          {['instructor','super_admin','admin'].includes(user?.role) && (
            <Link to="/instructor" className={`navbar-link ${loc.pathname.startsWith('/instructor') ? 'active' : ''}`}>
              {t('instructorPanel')}
            </Link>
          )}
          {['super_admin','admin'].includes(user?.role) && (
            <Link to="/admin" className={`navbar-link ${loc.pathname.startsWith('/admin') ? 'active' : ''}`}>
              {t('adminPanel')}
            </Link>
          )}
        </div>

        <div className="navbar-actions">
          <button className="navbar-btn" onClick={toggleTheme} title="Theme">
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button className="navbar-btn" onClick={toggleLang}>
            {lang === 'ar' ? 'EN' : 'عر'}
          </button>
          {user ? (
            <>
              <div className="avatar" style={{ background: user.color || '#3B82F6', width: 34, height: 34, fontSize: 13, cursor: 'pointer' }}
                onClick={() => nav('/dashboard')}>
                {user.avatar || user.name?.charAt(0)}
              </div>
              <Link to="/messages"><button className="navbar-btn" title={ar?'الرسائل':'Messages'}>💬</button></Link>
              <button className="navbar-btn" onClick={handleLogout}>{t('logout')}</button>
            </>
          ) : (
            <>
              <Link to="/login"><button className="navbar-btn">{t('login')}</button></Link>
              <Link to="/register"><button className="navbar-btn primary">{t('startFree')}</button></Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

// ── Toast ──────────────────────────────────────────────────────
export function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  return (
    <div className="toast-container">
      <div className={`toast toast-${toast.type || 'success'}`}>
        <span>{icons[toast.type] || '✅'}</span>
        <span>{toast.message}</span>
      </div>
    </div>
  );
}

// ── Spinner ────────────────────────────────────────────────────
export function Spinner() {
  return <div className="spinner-wrap"><div className="spinner" /></div>;
}

// ── Empty State ────────────────────────────────────────────────
export function EmptyState({ icon = '📭', title, sub }) {
  return (
    <div className="empty-state">
      <span className="icon">{icon}</span>
      <h3>{title}</h3>
      {sub && <p>{sub}</p>}
    </div>
  );
}

// ── Stat Card ──────────────────────────────────────────────────
export function StatCard({ icon, value, label, bg = '#F5C84220', color = '#d4a800' }) {
  return (
    <div className="stat-card">
      <div className="stat-icon" style={{ background: bg }}>
        <span>{icon}</span>
      </div>
      <div className="stat-info">
        <h3 style={{ color }}>{value}</h3>
        <p>{label}</p>
      </div>
    </div>
  );
}

// ── Course Card ────────────────────────────────────────────────
export function CourseCard({ course, lang = 'ar', onEnroll, hideEnroll = false }) {
  const thumbBg = {
    blue:   'linear-gradient(135deg,#1e3a5f,#2563eb20)',
    teal:   'linear-gradient(135deg,#0d3330,#14B8A620)',
    purple: 'linear-gradient(135deg,#2d1b5e,#7C3AED20)',
    coral:  'linear-gradient(135deg,#3d1a0a,#EA580C20)',
    green:  'linear-gradient(135deg,#0a2d1e,#10B98120)',
  };
  const badgeMap = {
    hot:  ['badge-warning', '🔥 HOT'],
    new:  ['badge-success', '✨ NEW'],
    free: ['badge-info',    lang === 'ar' ? 'مجاني' : 'Free'],
  };
  return (
    <div className="course-card">
      <div className="course-card-thumb" style={{ background: thumbBg[course.thumbnailColor] || thumbBg.blue }}>
        {course.thumbnail || '📚'}
        {course.badge && badgeMap[course.badge] && (
          <span className={`badge ${badgeMap[course.badge][0]}`}
            style={{ position: 'absolute', top: 10, insetInlineEnd: 10, fontSize: 11 }}>
            {badgeMap[course.badge][1]}
          </span>
        )}
      </div>
      <div className="course-card-body">
        <div className="course-card-cat">{lang === 'ar' ? course.category?.name : (course.category?.nameEn || course.category?.name)}</div>
        <div className="course-card-title">{lang === 'ar' ? course.title : (course.titleEn || course.title)}</div>
        <div className="course-card-meta">
          <span className="stars">{'★'.repeat(Math.round(course.rating || 0))}</span>
          <span>{course.rating?.toFixed(1)}</span>
          <span>·</span>
          <span>{course.studentsCount?.toLocaleString()} {lang === 'ar' ? 'طالب' : 'students'}</span>
        </div>
        {course.instructor && (
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <div className="avatar" style={{ width: 22, height: 22, fontSize: 10, background: course.instructor.color || '#3B82F6' }}>
              {course.instructor.avatar || course.instructor.name?.charAt(0)}
            </div>
            {course.instructor.name}
          </div>
        )}
        <div className="course-card-footer">
          <div>
            <span className={`course-price ${course.isFree ? 'free' : ''}`}>
              {course.isFree ? (lang === 'ar' ? 'مجاني' : 'Free') : `$${course.price}`}
            </span>
            {!course.isFree && course.originalPrice > course.price && (
              <span className="course-price-old">${course.originalPrice}</span>
            )}
          </div>
          {!hideEnroll && (
            <button className="btn btn-primary btn-sm" onClick={e => { e.stopPropagation(); onEnroll && onEnroll(course); }}>
              {lang === 'ar' ? 'سجّل الآن' : 'Enroll Now'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Footer ──────────────────────────────────────────────────────
export function Footer({ lang = 'ar' }) {
  const nav = useNavigate();
  const t = useT(lang);

  const cols = [
    { title: t('platform'), links: [
      [t('coursesCat'), '/courses'],
      [t('instructors'), '/instructors'],
      [t('blog'), '/blog'],
      [t('about'), '/about'],
    ]},
    { title: t('company'), links: [
      [t('aboutUs'), '/about'],
      [t('becomeInstructor'), '/register'],
      [t('contact'), '/about'],
    ]},
    { title: t('support'), links: [
      [lang==='ar'?'مركز المساعدة':'Help Center', '/about'],
      [lang==='ar'?'الأسئلة الشائعة':'FAQ', '/about'],
      [lang==='ar'?'الخصوصية':'Privacy', '/about'],
      [lang==='ar'?'شروط الاستخدام':'Terms', '/about'],
    ]},
  ];

  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <div className="footer-logo">
            <div className="navbar-logo-icon" style={{ width: 34, height: 34, fontSize: 16 }}>🎓</div>
            {lang === 'ar' ? 'أكاديمية ارتقاء' : 'Ertiqaa Academy'}
          </div>
          <p className="footer-desc">
            {lang === 'ar'
              ? 'منصة تعليمية عربية متكاملة توفر أفضل تجربة تعلم مدعومة بالذكاء الاصطناعي.'
              : 'A comprehensive Arab educational platform providing the best AI-powered learning experience.'}
          </p>
        </div>
        {(cols||[]).map(col => (
          <div key={col.title}>
            <div className="footer-col-title">{col.title}</div>
            {col.links.map(([label, path]) => (
              <span key={label} className="footer-link"
                onClick={() => { nav(path); window.scrollTo(0,0); }}
                style={{ cursor:'pointer' }}>
                {label}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="footer-bottom">
        <span>{t('copyright')}</span>
        <span>{t('designedBy')} <strong style={{ color: 'var(--primary)' }}>Huda Elmuthefer</strong></span>
        <div style={{ display: 'flex', gap: 8 }}>
          {['𝕏', 'in', '▶', '📷'].map(s => (
            <div key={s} style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(255,255,255,.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 12, color: '#94a3b8' }}>{s}</div>
          ))}
        </div>
      </div>
    </footer>
  );
}
