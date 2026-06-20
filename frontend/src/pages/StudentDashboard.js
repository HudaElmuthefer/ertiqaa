import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';
import { Spinner, EmptyState, StatCard } from '../components/index';
import { enrollmentsAPI, certificatesAPI, miscAPI, coursesAPI } from '../api';

export default function StudentDashboard() {
  const { user, lang, addToast } = useApp();
  const t = useT(lang);
  const nav = useNavigate();
  const ar = lang === 'ar';
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(() => searchParams.get('tab') || 'overview');
  const [enrollments, setEnrollments] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  // AI
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState([
    { from: 'ai', text: ar ? 'مرحباً! أنا مساعدك التعليمي الذكي 🤖 اسألني عن أي شيء في دراستك أو مجال التقنية.' : "Hello! I'm your AI learning assistant 🤖 Ask me anything about your studies or tech." }
  ]);
  const [aiLoading, setAiLoading] = useState(false);
  const aiEndRef = useRef(null);
  // Graduation project
  const [gradFile, setGradFile] = useState(null);
  const [gradNote, setGradNote] = useState('');
  const [gradUploading, setGradUploading] = useState(false);
  const [gradProjects, setGradProjects] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ertiqaa_grad_' + user?.id) || '[]'); } catch { return []; }
  });

  useEffect(() => {
    if (!user) { nav('/login'); return; }
    Promise.all([
      enrollmentsAPI.myEnrollments(),
      certificatesAPI.my(),
      miscAPI.achievements(),
      miscAPI.leaderboard(),
    ]).then(([e, c, a, l]) => {
      setEnrollments(e.data.enrollments);
      setCertificates(c.data.certificates);
      setAchievements(a.data.achievements);
      setLeaderboard(l.data.leaderboard);
    }).finally(() => setLoading(false));
  }, [user]);

  useEffect(() => { aiEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [aiMessages]);

  // Real Claude AI
  const sendAI = async () => {
    if (!aiInput.trim() || aiLoading) return;
    const q = aiInput.trim();
    setAiInput('');
    setAiMessages(m => [...m, { from: 'user', text: q }]);
    setAiLoading(true);
    try {
      const history = aiMessages.slice(-8).map(m => ({
        role: m.from === 'user' ? 'user' : 'assistant',
        content: m.text
      }));
      history.push({ role: 'user', content: q });
      const system = ar
        ? 'أنت مساعد تعليمي ذكي لمنصة أكاديمية ارتقاء. ساعد الطلاب في فهم البرمجة والتقنية. أجب بالعربية بوضوح مع أمثلة عملية.'
        : 'You are a smart educational assistant for Ertiqaa Academy. Help students understand programming and technology. Answer clearly with practical examples.';
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('ertiqaa_token')||''}` },
        body: JSON.stringify({ system, messages: history })
      });
      const data = await res.json();
      const reply = data.content?.[0]?.text || (ar ? 'عذراً، خطأ في الاستجابة.' : 'Sorry, response error.');
      setAiMessages(m => [...m, { from: 'ai', text: reply }]);
    } catch {
      setAiMessages(m => [...m, { from: 'ai', text: ar ? 'تأكد أن الـ Backend يعمل على المنفذ 3002.' : 'Make sure Backend is running on port 3002.' }]);
    }
    setAiLoading(false);
  };

  const submitGrad = () => {
    if (!gradFile) { addToast(ar ? 'الرجاء رفع ملف' : 'Please upload a file', 'error'); return; }
    setGradUploading(true);
    setTimeout(() => {
      const proj = { id: Date.now(), fileName: gradFile.name, note: gradNote, submittedAt: new Date().toISOString() };
      const updated = [...gradProjects, proj];
      setGradProjects(updated);
      localStorage.setItem('ertiqaa_grad_' + user?.id, JSON.stringify(updated));
      setGradFile(null); setGradNote('');
      addToast(ar ? 'تم رفع مشروع التخرج! 🎓' : 'Graduation project uploaded! 🎓');
      setGradUploading(false);
    }, 800);
  };

  const issueCert = async (courseId) => {
    try {
      await certificatesAPI.issue(courseId);
      addToast(ar ? 'تم إصدار الشهادة! 🏆' : 'Certificate issued! 🏆');
      const res = await certificatesAPI.my();
      setCertificates(res.data.certificates);
    } catch (err) { addToast(err.response?.data?.error || (ar ? 'أكمل الدورة 100% أولاً' : 'Complete course 100% first'), 'error'); }
  };

  const myRank = leaderboard.findIndex(u => u.id === user?.id) + 1;

  if (loading) return <Spinner />;

  // Student sidebar ONLY — no certificates/achievements/instructor links
  const sidebarItems = [
    ['overview',      '🏠', ar ? 'نظرة عامة' : 'Overview'],
    ['courses',       '📚', ar ? 'دوراتي' : 'My Courses'],
    ['assignments',   '📝', ar ? 'الواجبات' : 'Assignments'],
    ['graduation',    '🎓', ar ? 'مشروع التخرج' : 'Graduation Project'],
    ['certificates',  '🏆', ar ? 'شهاداتي' : 'Certificates'],
    ['achievements',  '🎖️', ar ? 'الإنجازات' : 'Achievements'],
    ['leaderboard',   '🏅', ar ? 'المتصدرون' : 'Leaderboard'],
    ['ai',            '🤖', ar ? 'مساعد AI' : 'AI Assistant'],
  ];

  return (
    <div className="dash-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">🎓</div>
          <span className="sidebar-logo-text">{ar ? 'ارتقاء' : 'Ertiqaa'}</span>
        </div>
        <div className="sidebar-user">
          <div className="avatar" style={{ background: user?.color || '#3B82F6', width: 38, height: 38 }}>{user?.avatar || user?.name?.charAt(0)}</div>
          <div>
            <div className="sidebar-user-name">{user?.name}</div>
            <div className="sidebar-user-role">🔥 {user?.streak || 14} {ar ? 'يوم' : 'day streak'}</div>
          </div>
        </div>
        <div className="sidebar-section">{ar ? 'التنقل' : 'Navigation'}</div>
        {(sidebarItems||[]).map(([key, icon, label]) => (
          <div key={key} className={`sidebar-item ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>
            <span className="s-icon">{icon}</span><span>{label}</span>
          </div>
        ))}
      </aside>

      <main className="dash-content">
        {/* ── OVERVIEW ── */}
        {tab === 'overview' && (
          <div className="fade-in">
            <div className="page-header">
              <div>
                <h2 style={{ fontSize: 22, fontWeight: 800 }}>
                  {ar ? <>مرحباً، <span style={{ color: 'var(--primary)' }}>{user?.name?.split(' ')[0]}</span> 👋</> : <>Welcome, <span style={{ color: 'var(--primary)' }}>{user?.name?.split(' ')[0]}</span> 👋</>}
                </h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{ar ? 'استمر في رحلتك التعليمية' : 'Continue your learning journey'}</p>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => nav('/courses')}>+ {ar ? 'استكشف دورات' : 'Explore Courses'}</button>
            </div>
            <div className="stats-grid">
              <StatCard icon="📚" value={(enrollments||[]).length} label={ar ? 'دوراتي' : 'My Courses'} bg="rgba(59,130,246,.1)" color="var(--info)" />
              <StatCard icon="🏆" value={(certificates||[]).length} label={ar ? 'الشهادات' : 'Certificates'} bg="rgba(245,200,66,.1)" color="var(--primary)" />
              <StatCard icon="⏱️" value="142" label={ar ? 'ساعات تعلم' : 'Hours Learned'} bg="rgba(20,184,166,.1)" color="var(--accent)" />
              <StatCard icon="⭐" value={(user?.points || 2840).toLocaleString()} label={ar ? 'نقاطي' : 'My Points'} bg="rgba(139,92,246,.1)" color="var(--purple)" />
            </div>
            <div className="card">
              <div className="card-header">
                <span style={{ fontWeight: 700 }}>{ar ? 'استمر من حيث توقفت' : 'Continue from where you left off'}</span>
                <button className="btn btn-outline btn-sm" onClick={() => setTab('courses')}>{ar ? 'عرض الكل' : 'View All'}</button>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {(enrollments||[]).length === 0
                  ? <EmptyState icon="📚" title={ar ? 'لم تسجّل في أي دورة بعد' : 'No courses yet'} sub={ar ? 'استكشف دوراتنا وابدأ رحلتك' : 'Explore our courses and start your journey'} />
                  : (enrollments||[]).slice(0,4).map(enr => (
                  <div key={enr.id} className="my-course-card" onClick={() => setTab('courses')}>
                    <div className="my-course-thumb" style={{ background: 'linear-gradient(135deg,#1e3a5f,#2d4a6e)' }}>{enr.course?.thumbnail || '📚'}</div>
                    <div className="my-course-info">
                      <div className="my-course-title">{ar ? enr.course?.title : (enr.course?.titleEn || enr.course?.title)}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 5 }}>{ar ? 'التقدم' : 'Progress'}: {enr.progress}%</div>
                      <div className="progress" style={{ height: 5 }}><div className="progress-bar" style={{ width: `${enr.progress}%` }} /></div>
                    </div>
                    {enr.progress >= 100 && <button className="btn btn-success btn-sm" onClick={e => { e.stopPropagation(); issueCert(enr.courseId); }}>🏆</button>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── MY COURSES (with content viewer) ── */}
        {tab === 'courses' && (
          <div className="fade-in">
            <div className="page-header">
              <h3 className="page-title"><span className="icon">📚</span>{ar ? 'دوراتي' : 'My Courses'} ({(enrollments||[]).length})</h3>
              <button className="btn btn-primary btn-sm" onClick={() => nav('/courses')}>+ {ar ? 'أضف دورة' : 'Add Course'}</button>
            </div>
            {(enrollments||[]).length === 0
              ? <EmptyState icon="📚" title={ar ? 'لا توجد دورات' : 'No courses yet'} />
              : <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {(enrollments||[]).map(enr => <CourseViewer key={enr.id} enr={enr} ar={ar} t={t} onIssueCert={issueCert} addToast={addToast} user={user} />)}
              </div>
            }
          </div>
        )}

        {/* ── ASSIGNMENTS ── */}
        {tab === 'assignments' && (
          <div className="fade-in">
            <h3 className="page-title" style={{ marginBottom: 20 }}><span className="icon">📝</span>{ar ? 'الواجبات' : 'Assignments'}</h3>
            {(enrollments||[]).length === 0
              ? <EmptyState icon="📝" title={ar ? 'لا توجد واجبات' : 'No assignments'} />
              : <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {(enrollments||[]).flatMap(enr =>
                  (enr.course?.assignments || []).map(asn => ({ ...asn, course: enr.course, courseId: enr.courseId }))
                ).map(asn => <AssignmentCard key={asn.id} asn={asn} ar={ar} t={t} user={user} addToast={addToast} />)}
              </div>
            }
          </div>
        )}

        {/* ── GRADUATION PROJECT ── */}
        {tab === 'graduation' && (
          <div className="fade-in">
            <h3 className="page-title" style={{ marginBottom: 20 }}><span className="icon">🎓</span>{ar ? 'مشروع التخرج' : 'Graduation Project'}</h3>
            <div className="card" style={{ marginBottom: 20 }}>
              <div className="card-header"><span style={{ fontWeight: 700 }}>📤 {ar ? 'رفع مشروع جديد' : 'Upload New Project'}</span></div>
              <div className="card-body">
                <div className="form-group">
                  <label className="form-label">{ar ? 'ملاحظة / وصف المشروع' : 'Project Note / Description'}</label>
                  <textarea className="form-control" rows={3} value={gradNote} onChange={e => setGradNote(e.target.value)}
                    placeholder={ar ? 'اكتب وصفاً مختصراً لمشروعك...' : 'Write a brief description of your project...'} style={{ resize: 'vertical' }} />
                </div>
                <div className="form-group">
                  <label className="form-label">{ar ? 'رفع ملف المشروع (PDF, ZIP, RAR...)' : 'Upload Project File (PDF, ZIP, RAR...)'}</label>
                  <input type="file" className="form-control" onChange={e => setGradFile(e.target.files[0])} accept=".pdf,.zip,.rar,.docx,.pptx" />
                </div>
                <button className="btn btn-primary" onClick={submitGrad} disabled={gradUploading || !gradFile}>
                  {gradUploading ? (ar ? 'جاري الرفع...' : 'Uploading...') : (ar ? 'رفع المشروع' : 'Upload Project')}
                </button>
              </div>
            </div>
            {gradProjects.length > 0 && (
              <div className="card">
                <div className="card-header"><span style={{ fontWeight: 700 }}>📋 {ar ? 'مشاريعي المرفوعة' : 'My Uploaded Projects'} ({gradProjects.length})</span></div>
                <div className="table-wrapper">
                  <table className={`table ${!ar ? 'en' : ''}`}>
                    <thead><tr>
                      <th>{ar ? 'اسم الملف' : 'File Name'}</th>
                      <th>{ar ? 'الملاحظة' : 'Note'}</th>
                      <th>{ar ? 'تاريخ الرفع' : 'Upload Date'}</th>
                      <th>{ar ? 'الحالة' : 'Status'}</th>
                    </tr></thead>
                    <tbody>
                      {(gradProjects||[]).map(p => (
                        <tr key={p.id}>
                          <td style={{ fontWeight: 600, fontSize: 13 }}>📄 {p.fileName}</td>
                          <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{p.note || '–'}</td>
                          <td style={{ fontSize: 12 }}>{new Date(p.submittedAt).toLocaleDateString(ar ? 'ar-IQ' : 'en-US')}</td>
                          <td><span className="badge badge-warning">⏳ {ar ? 'بانتظار المراجعة' : 'Pending Review'}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── CERTIFICATES ── */}
        {tab === 'certificates' && (
          <div className="fade-in">
            <h3 className="page-title" style={{ marginBottom: 20 }}><span className="icon">🏆</span>{ar ? 'شهاداتي' : 'My Certificates'} ({(certificates||[]).length})</h3>
            {(certificates||[]).length === 0
              ? <EmptyState icon="🏆" title={ar ? 'لا توجد شهادات بعد' : 'No certificates yet'} sub={ar ? 'أكمل دوراتك للحصول على شهادات معتمدة' : 'Complete courses to earn certified credentials'} />
              : <div className="grid-2">
                {(certificates||[]).map(cert => (
                  <div key={cert.id} className="card" style={{ padding: 28, textAlign: 'center', borderTop: '4px solid var(--primary)' }}>
                    <div style={{ fontSize: '3.5rem', marginBottom: 12 }}>🏆</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>
                      {ar ? 'شهادة إتمام دورة' : 'Course Completion Certificate'}
                    </div>
                    <h4 style={{ fontSize: 16, marginBottom: 8, fontWeight: 800 }}>{ar ? cert.course?.title : (cert.course?.titleEn || cert.course?.title)}</h4>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
                      {ar ? 'مُمنوحة لـ' : 'Awarded to'}: <strong>{user?.name}</strong>
                    </p>
                    <div style={{ background: 'var(--bg-primary)', borderRadius: 8, padding: '8px 12px', fontSize: 12, fontFamily: 'monospace', color: 'var(--primary)', fontWeight: 700, marginBottom: 14 }}>
                      {cert.certificateNumber}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      📅 {new Date(cert.issuedAt).toLocaleDateString(ar ? 'ar-IQ' : 'en-US')}
                    </div>
                  </div>
                ))}
              </div>
            }
          </div>
        )}

        {/* ── ACHIEVEMENTS (students only) ── */}
        {tab === 'achievements' && (
          <div className="fade-in">
            <h3 className="page-title" style={{ marginBottom: 20 }}><span className="icon">🎖️</span>{ar ? 'الإنجازات' : 'Achievements'}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: 16 }}>
              {(achievements||[]).map((ach, i) => {
                const unlocked = (user?.achievements || []).includes(ach.id) || i < 2;
                return (
                  <div key={ach.id} className="card" style={{ padding: 22, textAlign: 'center', opacity: unlocked ? 1 : .45, filter: unlocked ? 'none' : 'grayscale(1)', borderColor: unlocked ? 'var(--primary)' : 'var(--border)', transition: 'var(--transition)' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: 10 }}>{ach.icon}</div>
                    <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>{ar ? ach.name : (ach.nameEn || ach.name)}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, lineHeight: 1.5 }}>{ar ? ach.description : (ach.descriptionEn || ach.description)}</div>
                    <div style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 800 }}>+{ach.points} ⭐</div>
                    {unlocked && <div style={{ fontSize: 10, color: 'var(--success)', marginTop: 6, fontWeight: 700 }}>✓ {ar ? 'محقَّق' : 'Unlocked'}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── LEADERBOARD ── */}
        {tab === 'leaderboard' && (
          <div className="fade-in">
            <h3 className="page-title" style={{ marginBottom: 20 }}><span className="icon">🏅</span>{ar ? 'المتصدرون' : 'Leaderboard'}</h3>
            {myRank > 0 && (
              <div style={{ background: 'rgba(245,200,66,.08)', border: '1px solid rgba(245,200,66,.2)', borderRadius: 10, padding: '12px 16px', marginBottom: 16, fontSize: 14, fontWeight: 600 }}>
                🏆 {ar ? `ترتيبك الحالي: #${myRank}` : `Your current rank: #${myRank}`}
              </div>
            )}
            <div className="card">
              {(leaderboard||[]).map((u, i) => (
                <div key={u.id} className="lb-row" style={{ background: u.id === user?.id ? 'rgba(245,200,66,.06)' : 'transparent' }}>
                  <div className="lb-rank" style={{ color: i === 0 ? '#f59e0b' : i === 1 ? '#94a3b8' : i === 2 ? '#cd7f32' : 'var(--text-muted)' }}>
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                  </div>
                  <div className="avatar" style={{ background: u.color || '#3B82F6', width: 36, height: 36, fontSize: 13 }}>{u.avatar || u.name?.charAt(0)}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{u.name} {u.id === user?.id && <span style={{ fontSize: 11, color: 'var(--primary)' }}>({ar ? 'أنت' : 'You'})</span>}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>🔥 {u.streak || 0} {ar ? 'يوم' : 'days'}</div>
                  </div>
                  <div style={{ fontWeight: 800, color: 'var(--primary)' }}>{(u.points || 0).toLocaleString()} ⭐</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── AI ASSISTANT (real Claude API) ── */}
        {tab === 'ai' && (
          <div className="fade-in">
            <h3 className="page-title" style={{ marginBottom: 20 }}><span className="icon">🤖</span>{ar ? 'مساعد AI' : 'AI Assistant'}</h3>
            <div className="card" style={{ maxWidth: 760 }}>
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 40, height: 40, background: 'linear-gradient(135deg,var(--info),var(--purple))', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🤖</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{ar ? 'مساعد ارتقاء AI' : 'Ertiqaa AI Assistant'}</div>
                    <div style={{ fontSize: 11, color: aiLoading ? 'var(--warning)' : 'var(--success)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: aiLoading ? 'var(--warning)' : 'var(--success)', display: 'inline-block' }} />
                      {aiLoading ? (ar ? 'يكتب...' : 'Typing...') : (ar ? 'متصل الآن' : 'Online')}
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ height: 380, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {(aiMessages||[]).map((msg, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: msg.from === 'user' ? 'flex-end' : 'flex-start', gap: 8 }}>
                    {msg.from === 'ai' && <div style={{ width: 28, height: 28, background: 'linear-gradient(135deg,var(--info),var(--purple))', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0, marginTop: 2 }}>🤖</div>}
                    <div style={{ maxWidth: '75%', padding: '11px 15px', borderRadius: msg.from === 'user' ? '14px 14px 4px 14px' : '4px 14px 14px 14px', fontSize: 13.5, lineHeight: 1.65, background: msg.from === 'user' ? 'var(--primary)' : 'var(--bg-primary)', color: msg.from === 'user' ? '#000' : 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {aiLoading && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <div style={{ width: 28, height: 28, background: 'linear-gradient(135deg,var(--info),var(--purple))', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>🤖</div>
                    <div style={{ padding: '12px 16px', background: 'var(--bg-primary)', borderRadius: '4px 14px 14px 14px', display: 'flex', gap: 4, alignItems: 'center' }}>
                      {[0,1,2].map(i => <span key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--text-muted)', display: 'inline-block', animation: `bounce .8s ease ${i * .15}s infinite` }} />)}
                    </div>
                  </div>
                )}
                <div ref={aiEndRef} />
              </div>
              <div style={{ padding: 14, borderTop: '1px solid var(--border)', display: 'flex', gap: 8 }}>
                <input className="form-control" placeholder={ar ? 'اسأل عن أي شيء في دراستك...' : 'Ask anything about your studies...'} value={aiInput}
                  onChange={e => setAiInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendAI()} disabled={aiLoading} />
                <button className="btn btn-primary" onClick={sendAI} disabled={aiLoading || !aiInput.trim()}>
                  {ar ? 'إرسال' : 'Send'}
                </button>
              </div>
            </div>
            <style>{`@keyframes bounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-5px)} }`}</style>
          </div>
        )}
      </main>
    </div>
  );
}

// ── Course Viewer (student sees sections/lectures/files) ──────
function CourseViewer({ enr, ar, t, onIssueCert, addToast, user }) {
  const [open, setOpen] = useState(false);
  const [openSec, setOpenSec] = useState(null);
  const course = enr.course;
  if (!course) return null;

  return (
    <div className="card" style={{ overflow: 'visible' }}>
      <div style={{ padding: 16, display: 'flex', gap: 14, alignItems: 'center', cursor: 'pointer' }} onClick={() => setOpen(o => !o)}>
        <div style={{ width: 56, height: 48, background: 'linear-gradient(135deg,#1e3a5f,#2d4a6e)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem', flexShrink: 0 }}>{course.thumbnail || '📚'}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{ar ? course.title : (course.titleEn || course.title)}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>{ar ? 'التقدم' : 'Progress'}: {enr.progress}%</div>
          <div className="progress" style={{ height: 6 }}><div className="progress-bar" style={{ width: `${enr.progress}%` }} /></div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
          {enr.progress >= 100 && (
            <button className="btn btn-success btn-sm" onClick={e => { e.stopPropagation(); onIssueCert(enr.courseId); }}>🏆 {ar ? 'احصل على الشهادة' : 'Get Certificate'}</button>
          )}
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{open ? '▲' : '▼'} {ar ? 'المحتوى' : 'Content'}</span>
        </div>
      </div>

      {open && (
        <div style={{ borderTop: '1px solid var(--border)', padding: 16 }}>
          {!(course.curriculum?.length) ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>
              {ar ? 'لم يتم إضافة محتوى لهذه الدورة بعد' : 'No content added yet for this course'}
            </p>
          ) : (course?.curriculum||[]).map((sec, si) => (
            <div key={sec.id} className="curr-section" style={{ marginBottom: 8 }}>
              <div className="curr-section-header" onClick={() => setOpenSec(openSec === sec.id ? null : sec.id)}>
                <span>{si + 1}. {ar ? sec.title : (sec.titleEn || sec.title)}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{(sec.lectures || []).length} {ar ? 'محاضرة' : 'lectures'} {openSec === sec.id ? '▲' : '▼'}</span>
              </div>
              {openSec === sec.id && (sec.lectures || []).map(lec => (
                <div key={lec.id} className="curr-lecture">
                  <span className="lec-icon">🎬</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{ar ? lec.title : (lec.titleEn || lec.title)}</div>
                    {lec.videoUrl && (
                      <div style={{ marginTop: 6 }}>
                        {lec.videoUrl.startsWith('/uploads/') ? (
                          <video controls style={{ width: '100%', maxHeight: 220, borderRadius: 6, background: '#000' }}>
                            <source src={`${process.env.REACT_APP_BACKEND_URL || (window.location.hostname === "localhost" ? "http://localhost:3002" : "")}${lec.videoUrl}`} />
                          </video>
                        ) : lec.videoUrl.includes('youtube') || lec.videoUrl.includes('youtu.be') || lec.videoUrl.includes('embed') ? (
                          <div style={{ position: 'relative', paddingBottom: '45%', height: 0, overflow: 'hidden', borderRadius: 8 }}>
                            <iframe
                              src={lec.videoUrl.includes('embed/') ? lec.videoUrl : lec.videoUrl.replace('watch?v=', 'embed/').replace('youtu.be/', 'www.youtube.com/embed/')}
                              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none', borderRadius: 8 }}
                              allowFullScreen title={lec.title} />
                          </div>
                        ) : (
                          <a href={lec.videoUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">▶ {ar ? 'مشاهدة الفيديو' : 'Watch Video'}</a>
                        )}
                      </div>
                    )}
                  </div>
                  {lec.isFree && <span className="badge badge-success" style={{ fontSize: 10 }}>{ar ? 'مجاني' : 'Free'}</span>}
                  <span className="lec-dur">{lec.duration}</span>
                </div>
              ))}
            </div>
          ))}

          {/* Course quizzes */}
          {(course.quizzes || []).length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>❓ {ar ? 'اختبارات الدورة' : 'Course Quizzes'}</div>
              {(course?.quizzes||[]).map(quiz => (
                <QuizPlayer key={quiz.id} quiz={quiz} ar={ar} addToast={addToast} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Mini Quiz Player ────────────────────────────────────────────
function QuizPlayer({ quiz, ar, addToast }) {
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  const submit = () => {
    let correct = 0;
    (quiz.questions || []).forEach(q => { if (answers[q.id] === q.answer) correct++; });
    setScore(correct);
    setSubmitted(true);
    addToast(ar ? `نتيجتك: ${correct}/${(quiz.questions||[]).length} ✅` : `Score: ${correct}/${(quiz.questions||[]).length} ✅`);
  };

  return (
    <div className="card" style={{ marginBottom: 8, borderColor: 'rgba(59,130,246,.3)' }}>
      <div style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => setOpen(o => !o)}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>❓ {ar ? quiz.title : (quiz.titleEn || quiz.title)}</span>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{(quiz.questions||[]).length} {ar ? 'سؤال' : 'questions'} {open ? '▲' : '▼'}</span>
      </div>
      {open && (
        <div style={{ padding: 16, borderTop: '1px solid var(--border)' }}>
          {submitted ? (
            <div style={{ textAlign: 'center', padding: 20 }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 10 }}>{score === quiz.questions?.length ? '🏆' : score >= quiz.questions?.length / 2 ? '⭐' : '📚'}</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)', marginBottom: 6 }}>{score}/{quiz.questions?.length}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>{ar ? 'إجاباتك الصحيحة' : 'Correct answers'}</div>
              <button className="btn btn-outline btn-sm" onClick={() => { setAnswers({}); setSubmitted(false); setScore(0); }}>{ar ? 'إعادة المحاولة' : 'Try Again'}</button>
            </div>
          ) : (
            <>
              {(quiz.questions || []).map((q, i) => (
                <div key={q.id} style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{i + 1}. {ar ? q.question : (q.questionEn || q.question)}</div>
                  {(ar ? q.options : (q.optionsEn || q.options) || []).map((opt, oi) => (
                    <div key={oi} className="quiz-option" style={{ borderColor: answers[q.id] === oi ? 'var(--primary)' : 'var(--border)', background: answers[q.id] === oi ? 'rgba(245,200,66,.08)' : 'transparent' }}
                      onClick={() => setAnswers(a => ({ ...a, [q.id]: oi }))}>
                      <span style={{ marginInlineEnd: 8, fontWeight: 700, color: 'var(--primary)' }}>{String.fromCharCode(65 + oi)}.</span>{opt}
                    </div>
                  ))}
                </div>
              ))}
              <button className="btn btn-primary btn-sm" onClick={submit} disabled={Object.keys(answers).length < (quiz.questions||[]).length}>
                {ar ? 'تسليم الإجابات' : 'Submit Answers'}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ── Assignment Card ─────────────────────────────────────────────
function AssignmentCard({ asn, ar, t, user, addToast }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const mySubmission = (asn.submissions || []).find(s => s.userId === user?.id);

  const submit = async () => {
    if (!file && !note) { addToast(ar ? 'الرجاء إضافة ملاحظة أو ملف' : 'Add a note or file', 'error'); return; }
    setLoading(true);
    try {
      const form = new FormData();
      form.append('note', note);
      if (file) form.append('file', file);
      await coursesAPI.submitAssignment(asn.courseId, asn.id, form);
      addToast(ar ? 'تم تسليم الواجب! ✅' : 'Assignment submitted! ✅');
      setOpen(false);
      window.location.reload();
    } catch (err) { addToast(err.response?.data?.error || t('error'), 'error'); }
    finally { setLoading(false); }
  };

  return (
    <div className="card">
      <div className="card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ flex: 1 }}>
            <h4 style={{ fontSize: 15, marginBottom: 4 }}>{ar ? asn.title : (asn.titleEn || asn.title)}</h4>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>{ar ? asn.description : (asn.descriptionEn || asn.description)}</p>
            {asn.dueDate && <div style={{ fontSize: 12, color: 'var(--warning)', marginTop: 6, fontWeight: 600 }}>📅 {ar ? 'تاريخ التسليم:' : 'Due:'} {new Date(asn.dueDate).toLocaleDateString(ar ? 'ar-IQ' : 'en-US')}</div>}
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>📚 {ar ? asn.course?.title : (asn.course?.titleEn || asn.course?.title)}</div>
          </div>
          <div>
            {mySubmission
              ? <span className={`badge ${mySubmission.grade !== null ? 'badge-success' : 'badge-warning'}`}>{mySubmission.grade !== null ? `✅ ${mySubmission.grade}/100` : (ar ? '⏳ بانتظار التصحيح' : '⏳ Pending')}</span>
              : <button className="btn btn-primary btn-sm" onClick={() => setOpen(o => !o)}>{open ? (ar ? 'إخفاء' : 'Hide') : (ar ? 'تسليم الواجب' : 'Submit')}</button>
            }
          </div>
        </div>
        {mySubmission?.feedback && (
          <div style={{ marginTop: 12, background: 'rgba(16,185,129,.08)', border: '1px solid rgba(16,185,129,.2)', borderRadius: 8, padding: '10px 14px', fontSize: 13 }}>
            💬 <strong>{ar ? 'ملاحظة المدرب:' : 'Instructor feedback:'}</strong> {mySubmission.feedback}
          </div>
        )}
        {open && !mySubmission && (
          <div style={{ marginTop: 14, padding: 16, background: 'var(--bg-primary)', borderRadius: 8 }}>
            <div className="form-group">
              <label className="form-label">{ar ? 'ملاحظة / إجابتك' : 'Note / Your Answer'}</label>
              <textarea className="form-control" rows={3} value={note} onChange={e => setNote(e.target.value)} style={{ resize: 'vertical' }} placeholder={ar ? 'اكتب إجابتك هنا...' : 'Write your answer here...'} />
            </div>
            <div className="form-group">
              <label className="form-label">{ar ? 'رفع ملف (اختياري)' : 'Upload File (optional)'}</label>
              <input type="file" className="form-control" onChange={e => setFile(e.target.files[0])} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary btn-sm" onClick={submit} disabled={loading}>{loading ? (ar ? 'جاري الإرسال...' : 'Submitting...') : (ar ? 'إرسال' : 'Submit')}</button>
              <button className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>{ar ? 'إلغاء' : 'Cancel'}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
