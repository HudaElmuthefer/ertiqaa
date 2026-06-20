import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';
import { CourseCard, Footer, Spinner } from '../components/index';
import { coursesAPI, categoriesAPI, analyticsAPI, enrollmentsAPI } from '../api';

export default function HomePage() {
  const { lang, user, addToast } = useApp();
  const t = useT(lang);
  const nav = useNavigate();
  const ar = lang === 'ar';
  const [courses, setCourses] = useState([]);
  const [cats, setCats] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      coursesAPI.getAll({ featured: true, limit: 6 }),
      categoriesAPI.getAll(),
      analyticsAPI.stats(),
    ]).then(([c, cat, s]) => {
      setCourses(c.data.courses);
      setCats(cat.data.categories);
      setStats(s.data.stats);
    }).finally(() => setLoading(false));
  }, []);

  const handleEnroll = async (course) => {
    if (!user) { addToast(ar ? 'سجّل دخولك أولاً' : 'Please login first', 'info'); nav('/login'); return; }
    try {
      if (course.isFree) { await enrollmentsAPI.enroll(course.id); addToast(ar ? 'تم التسجيل! 🎉' : 'Enrolled! 🎉'); nav('/dashboard'); }
      else nav(`/courses/${course.id}`);
    } catch (err) { addToast(err.response?.data?.error || t('error'), 'error'); }
  };

  const features = ar ? [
    ['🤖', '#3b82f620', 'مساعد AI ذكي', 'يجيب على أسئلتك ويحلل أداءك فورياً على مدار الساعة'],
    ['🏆', '#F5C84220', 'شهادات معتمدة دولياً', 'شهادات برمز QR معترف بها من الشركات العالمية'],
    ['📊', '#14B8A620', 'تحليلات تعليمية', 'لوحة تحكم تتتبع تقدمك وتقترح مسارات مخصصة'],
    ['🎮', '#8b5cf620', 'تعلم تفاعلي', 'نقاط وشارات وتحديات أسبوعية تجعل التعلم ممتعاً'],
    ['📱', '#f9731620', 'متاح على كل الأجهزة', 'تطبيق iOS وAndroid مع دعم التحميل أوفلاين'],
    ['🎥', '#10b98120', 'جلسات مباشرة', 'جلسات تفاعلية مع المدربين وغرف نقاش حية'],
  ] : [
    ['🤖', '#3b82f620', 'Smart AI Assistant', 'Answers your questions and analyzes your performance 24/7'],
    ['🏆', '#F5C84220', 'Global Certificates', 'QR-coded certificates recognized by top companies worldwide'],
    ['📊', '#14B8A620', 'Learning Analytics', 'Smart dashboard tracking your progress with custom paths'],
    ['🎮', '#8b5cf620', 'Gamified Learning', 'Points, badges, and weekly challenges make learning fun'],
    ['📱', '#f9731620', 'All Devices', 'iOS & Android app with offline download support'],
    ['🎥', '#10b98120', 'Live Sessions', 'Interactive sessions with instructors and live Q&A'],
  ];

  const testimonials = ar ? [
    ['خالد الحربي', 'Frontend Developer @ TechCorp', '#3B82F6', 'أكاديمية ارتقاء غيّرت مسيرتي. تعلمت React وNode.js وحصلت على وظيفة خلال 4 أشهر!'],
    ['رنا السالم', 'Data Analyst @ Analytics Co', '#14B8A6', 'المساعد AI كان نقطة التحول. أنجزت دورة 6 أشهر في 10 أسابيع فقط!'],
    ['عبدالله العتيبي', 'Cloud Engineer @ AWS Partner', '#8B5CF6', 'الشهادات معترف بها دولياً. زاد راتبي 70% بعد شهادة AWS!'],
  ] : [
    ['Khalid Al-Harbi', 'Frontend Developer @ TechCorp', '#3B82F6', 'Ertiqaa Academy changed my career. Learned React & Node.js and got a job in 4 months!'],
    ['Rana Al-Salem', 'Data Analyst @ Analytics Co', '#14B8A6', 'The AI assistant was a game changer. Completed a 6-month course in 10 weeks!'],
    ['Abdullah Al-Otaibi', 'Cloud Engineer @ AWS Partner', '#8B5CF6', 'Globally recognized certificates boosted my salary by 70%!'],
  ];

  if (loading) return <Spinner />;

  return (
    <div>
      {/* ── HERO ── */}
      <section className="hero">
        <div className="hero-grid" />
        <div className="hero-glow" />
        <div style={{ maxWidth: 1380, margin: '0 auto', width: '100%', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '5px 14px', border: '1px solid rgba(245,200,66,.3)', borderRadius: 100, fontSize: 12, fontWeight: 600, color: 'var(--primary)', background: 'rgba(245,200,66,.08)', marginBottom: 20 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--primary)', display: 'inline-block' }} />
                {ar ? 'منصة تعليمية #1 في الوطن العربي' : '#1 Educational Platform in the Arab World'}
              </div>
              <h1 style={{ fontSize: 'clamp(2rem,4vw,3rem)', fontWeight: 900, lineHeight: 1.15, marginBottom: 20 }}>
                {ar ? <>تعلّم بلا حدود<br />و<span style={{ color: 'var(--primary)' }}>ارتقِ بمستقبلك</span></> : <>Learn Without Limits<br />&amp; <span style={{ color: 'var(--primary)' }}>Elevate Your Future</span></>}
              </h1>
              <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.8, marginBottom: 28, maxWidth: 480 }}>{t('heroSub')}</p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 36 }}>
                <button className="btn btn-primary btn-lg" onClick={() => nav('/courses')}>{t('exploreCourses')}</button>
                <button className="btn btn-outline btn-lg" onClick={() => user ? nav('/dashboard') : nav('/register')}>{t('tryFree')}</button>
              </div>
              <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap', paddingTop: 24, borderTop: '1px solid var(--border)' }}>
                {[
                  [stats?.totalStudents ? `+${Math.round(stats.totalStudents/1000)}K` : '+120K', t('registeredStudents')],
                  ['+3,500', t('specializedCourses')],
                  ['+850', t('expertInstructors')],
                  ['4.9★', t('studentRating')],
                ].map(([val, label]) => (
                  <div key={label}>
                    <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--primary)' }}>{val}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{label}</div>
                  </div>
                ))}
              </div>
            </div>
            {/* Visual */}
            <div style={{ position: 'relative' }}>
              <div className="card" style={{ overflow: 'hidden', transform: 'perspective(1000px) rotateY(-6deg) rotateX(2deg)', boxShadow: 'var(--shadow-lg)', cursor:'pointer' }} onClick={()=>nav('/courses')}>
                <div style={{ height: 170, background: 'linear-gradient(135deg,#1e3a5f,#2d4a6e)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3.5rem' }}>🚀</div>
                <div className="card-body" style={{ padding: 16 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', marginBottom: 6 }}>{ar ? 'تطوير الويب' : 'Web Development'}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>{ar ? 'React 19 من الصفر للاحتراف' : 'React 19 – Zero to Professional'}</div>
                  <div style={{ marginBottom: 6, display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
                    <span>{ar ? 'التقدم' : 'Progress'}</span><span>67%</span>
                  </div>
                  <div className="progress"><div className="progress-bar" style={{ width: '67%' }} /></div>
                </div>
              </div>
              <div style={{ position: 'absolute', top: -16, insetInlineStart: -28, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '10px 14px', boxShadow: 'var(--shadow-lg)', display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(245,200,66,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🏆</div>
                <div><div style={{ fontWeight: 700, fontSize: 12 }}>{ar ? 'شهادة معتمدة' : 'Certified'}</div><div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{ar ? 'معترف بها دولياً' : 'Globally Recognized'}</div></div>
              </div>
              <div style={{ position: 'absolute', bottom: -12, insetInlineEnd: -20, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '10px 14px', boxShadow: 'var(--shadow-lg)', display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(59,130,246,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🤖</div>
                <div><div style={{ fontWeight: 700, fontSize: 12 }}>{ar ? 'ذكي AI' : 'Smart AI'}</div><div style={{ fontSize: 10, color: 'var(--text-muted)' }}>24/7</div></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CATEGORIES ── */}
      <section className="section" style={{ background: 'var(--bg-secondary)' }}>
        <div style={{ maxWidth: 1380, margin: '0 auto' }}>
          <div className="section-header">
            <div className="section-tag">{ar ? 'التخصصات' : 'Specializations'}</div>
            <h2 className="section-title">{ar ? 'تصفّح حسب المجال' : 'Browse by Field'}</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 16 }}>
            {(cats||[]).map(cat => (
              <div key={cat.id} className="card" style={{ padding: 20, textAlign: 'center', cursor: 'pointer', transition: 'var(--transition)' }}
                onClick={() => nav(`/courses?category=${cat.id}`)}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none'; }}>
                <div style={{ fontSize: '2rem', marginBottom: 8 }}>{cat.icon}</div>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{ar ? cat.name : (cat.nameEn || cat.name)}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{cat.courseCount} {ar ? 'دورة' : 'courses'}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURED COURSES ── */}
      <section className="section">
        <div style={{ maxWidth: 1380, margin: '0 auto' }}>
          <div className="section-header">
            <div className="section-tag">{ar ? 'الدورات المميزة' : 'Featured Courses'}</div>
            <h2 className="section-title">{t('mostDemanded')}</h2>
          </div>
          <div className="courses-grid">
            {(courses||[]).map(course => (
              <div key={course.id} onClick={() => nav(`/courses/${course.id}`)}>
                <CourseCard course={course} lang={lang} onEnroll={handleEnroll} />
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 32 }}>
            <button className="btn btn-outline btn-lg" onClick={() => nav('/courses')}>
              {ar ? 'عرض جميع الدورات ←' : 'View All Courses →'}
            </button>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="section" style={{ background: 'var(--bg-secondary)' }}>
        <div style={{ maxWidth: 1380, margin: '0 auto' }}>
          <div className="section-header">
            <div className="section-tag">{ar ? 'لماذا ارتقاء؟' : 'Why Ertiqaa?'}</div>
            <h2 className="section-title">{ar ? 'تجربة تعليمية لا مثيل لها' : 'An Unmatched Learning Experience'}</h2>
          </div>
          <div className="grid-3">
            {(features||[]).map(([icon, bg, title, desc]) => (
              <div key={title} className="card" style={{ padding: 24 }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, marginBottom: 14 }}>{icon}</div>
                <h4 style={{ fontSize: 15, marginBottom: 8 }}>{title}</h4>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.7 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section className="section">
        <div style={{ maxWidth: 1380, margin: '0 auto' }}>
          <div className="section-header">
            <div className="section-tag">{ar ? 'آراء المتعلمين' : 'Student Reviews'}</div>
            <h2 className="section-title">{ar ? 'قصص نجاح حقيقية' : 'Real Success Stories'}</h2>
          </div>
          <div className="grid-3">
            {(testimonials||[]).map(([name, role, color, quote]) => (
              <div key={name} className="card" style={{ padding: 24 }}>
                <div className="stars" style={{ marginBottom: 10 }}>★★★★★</div>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.8, fontStyle: 'italic', marginBottom: 16 }}>"{quote}"</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="avatar" style={{ background: color, width: 38, height: 38 }}>{name.charAt(0)}</div>
                  <div><div style={{ fontSize: 13, fontWeight: 700 }}>{name}</div><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{role}</div></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ background: 'var(--sidebar-bg)', padding: '60px 24px', textAlign: 'center' }}>
        <div style={{ maxWidth: 700, margin: '0 auto' }}>
          <h2 style={{ fontSize: 'clamp(1.6rem,3vw,2.4rem)', fontWeight: 900, color: '#fff', marginBottom: 12 }}>
            {ar ? 'لا تنتظر. ارتقِ بمستقبلك الآن' : "Don't Wait. Elevate Your Future Now"}
          </h2>
          <p style={{ color: '#64748b', marginBottom: 28, fontSize: 15 }}>
            {ar ? 'انضم لأكثر من 120,000 متعلم يطورون مهاراتهم يومياً' : 'Join over 120,000 learners developing their skills daily'}
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-lg" onClick={() => user ? nav('/courses') : nav('/register')}>
              {ar ? 'ابدأ مجاناً الآن' : 'Start Free Now'}
            </button>
            <button className="btn btn-outline btn-lg" style={{ borderColor: '#334155', color: '#94a3b8' }} onClick={() => nav('/courses')}>
              {ar ? 'تصفح الكتالوج' : 'Browse Catalog'}
            </button>
          </div>
        </div>
      </section>

      <Footer lang={lang} />
    </div>
  );
}
