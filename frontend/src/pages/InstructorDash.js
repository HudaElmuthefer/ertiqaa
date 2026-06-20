import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';
import { Spinner, StatCard, EmptyState } from '../components/index';
import { analyticsAPI, coursesAPI, lectureAPI, walletAPI, withdrawalsAPI, blogAPI, blogManageAPI } from '../api';

export default function InstructorDash() {
  const { user, lang, addToast } = useApp();
  const t = useT(lang);
  const nav = useNavigate();
  const ar = lang === 'ar';
  const [tab, setTab] = useState('mycourses');
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // Create course form
  const [newCourse, setNewCourse] = useState({ title: '', titleEn: '', description: '', descriptionEn: '', price: 49, originalPrice: 199, level: 'beginner', thumbnail: '💻', thumbnailColor: 'blue', categoryId: 'cat-001', isFree: false, isPublished: true, payoutMethod: 'paypal', payoutAccount: '' });
  // Content management
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [contentTab, setContentTab] = useState('sections');
  const [newSection, setNewSection] = useState({ title: '', titleEn: '' });
  const [newLecture, setNewLecture] = useState({ title: '', titleEn: '', duration: '', isFree: false, videoUrl: '', videoType: 'url' });
  const [lectureFile, setLectureFile] = useState(null);
  const [activeSec, setActiveSec] = useState(null);
  const [editLec, setEditLec] = useState(null);
  const [wallet, setWallet]   = useState(null);
  const [withdrawals, setWDs] = useState([]);
  const [wdForm, setWDForm]   = useState({ amount:'', method:'paypal', accountDetails:'' });
  // Quiz builder
  const [newQuiz, setNewQuiz] = useState({ title: '', titleEn: '', questions: [] });
  const [newQ, setNewQ] = useState({ question: '', questionEn: '', options: ['','','',''], optionsEn: ['','','',''], answer: 0 });
  // Assignment
  const [newAssignment, setNewAssignment] = useState({ title: '', titleEn: '', description: '', descriptionEn: '', dueDate: '' });
  // File upload
  const [fileUpload, setFileUpload] = useState(null);
  const [fileTitle, setFileTitle] = useState('');

  const reload = async () => {
    const [an, w, wd] = await Promise.all([
      analyticsAPI.instructor(),
      walletAPI.my(),
      withdrawalsAPI.my(),
    ]);
    setAnalytics(an.data.analytics);
    setWallet(w.data.wallet);
    setWDs(wd.data.withdrawals);
  };

  // Reload analytics after changes
  const reloadAnalytics = async () => {
    try { const r = await analyticsAPI.instructor(); setAnalytics(r.data.analytics); } catch {}
  };

  useEffect(() => {
    if (!user) { nav('/login'); return; }
    reload().finally(() => setLoading(false));
  }, [user]);

  // After selecting a course, reload its full data from API
  const refreshCourse = async () => {
    if (!selectedCourse) return;
    try { const r = await coursesAPI.getOne(selectedCourse.id); setSelectedCourse(r.data.course); }
    catch {}
  };

  const selectCourse = async (c) => {
    try {
      const res = await coursesAPI.getOne(c.id);
      setSelectedCourse(res.data.course);
    } catch { setSelectedCourse(c); }
    setActiveSec(null);
    setTab('content');
  };

  const deleteLecture = async (secId, lecId) => {
    if (!window.confirm(ar?'حذف هذه المحاضرة؟':'Delete this lecture?')) return;
    try { await lectureAPI.delete(selectedCourse.id, secId, lecId); addToast(ar?'تم الحذف':'Deleted'); await refreshCourse(); }
    catch { addToast(t('error'),'error'); }
  };

  const saveEditLec = async () => {
    if (!editLec) return;
    try { await lectureAPI.update(selectedCourse.id, editLec.secId, editLec.id, { title:editLec.title, titleEn:editLec.titleEn, duration:editLec.duration, videoUrl:editLec.videoUrl, isFree:editLec.isFree }); addToast(ar?'تم التعديل':'Updated'); setEditLec(null); await refreshCourse(); }
    catch { addToast(t('error'),'error'); }
  };

  const deleteSection = async (secId) => {
    if (!window.confirm(ar?'حذف الوحدة وكل محتواها؟':'Delete section and all content?')) return;
    try { await lectureAPI.deleteSection(selectedCourse.id, secId); addToast(ar?'تم الحذف':'Deleted'); await refreshCourse(); }
    catch { addToast(t('error'),'error'); }
  };

  const requestWithdrawal = async () => {
    if (!wdForm.amount || !wdForm.accountDetails) return addToast(ar?'أكمل جميع الحقول':'Fill all fields','error');
    try { await withdrawalsAPI.request(wdForm); addToast(ar?'تم إرسال طلب السحب ✅':'Request sent ✅'); setWDForm({ amount:'', method:'paypal', accountDetails:'' }); await reload(); }
    catch (err) { addToast(err.response?.data?.error||t('error'),'error'); }
  };

    const createCourse = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      await coursesAPI.create(newCourse);
      addToast(ar ? 'تم إنشاء الدورة! ✅' : 'Course created! ✅');
      await reload();
      setNewCourse({ title: '', titleEn: '', description: '', descriptionEn: '', price: 49, originalPrice: 199, level: 'beginner', thumbnail: '💻', thumbnailColor: 'blue', categoryId: 'cat-001', isFree: false, isPublished: true, payoutMethod: 'paypal', payoutAccount: '' });
      setTab('mycourses');
    } catch (err) { addToast(err.response?.data?.error || t('error'), 'error'); }
    finally { setSaving(false); }
  };

  const addSection = async () => {
    if (!newSection.title.trim()) { addToast(ar ? 'أدخل عنوان الوحدة' : 'Enter section title', 'error'); return; }
    try {
      await coursesAPI.addSection(selectedCourse.id, newSection);
      addToast(ar ? 'تم إضافة الوحدة ✅' : 'Section added ✅');
      setNewSection({ title: '', titleEn: '' });
      const res = await coursesAPI.getOne(selectedCourse.id);
      setSelectedCourse(res.data.course);
    } catch (err) { addToast(err.response?.data?.error || t('error'), 'error'); }
  };

  const addLecture = async (sectionId) => {
    if (!newLecture.title.trim()) { addToast(ar ? 'أدخل عنوان المحاضرة' : 'Enter lecture title', 'error'); return; }
    setSaving(true);
    try {
      const form = new FormData();
      form.append('title', newLecture.title);
      form.append('titleEn', newLecture.titleEn);
      form.append('duration', newLecture.duration);
      form.append('isFree', newLecture.isFree);
      form.append('videoType', newLecture.videoType);
      if (newLecture.videoType === 'url') form.append('videoUrl', newLecture.videoUrl);
      else if (lectureFile) form.append('video', lectureFile);
      await coursesAPI.addLecture(selectedCourse.id, sectionId, form);
      addToast(ar ? 'تم إضافة المحاضرة ✅' : 'Lecture added ✅');
      setNewLecture({ title: '', titleEn: '', duration: '', isFree: false, videoUrl: '', videoType: 'url' });
      setLectureFile(null);
      const res = await coursesAPI.getOne(selectedCourse.id);
      setSelectedCourse(res.data.course);
    } catch (err) { addToast(err.response?.data?.error || t('error'), 'error'); }
    finally { setSaving(false); }
  };

  const addQuizWithQ = async () => {
    if (!newQuiz.title.trim()) { addToast(ar ? 'أدخل عنوان الاختبار' : 'Enter quiz title', 'error'); return; }
    try {
      await coursesAPI.addQuiz(selectedCourse.id, newQuiz);
      addToast(ar ? 'تم إضافة الاختبار ✅' : 'Quiz added ✅');
      setNewQuiz({ title: '', titleEn: '', questions: [] });
      setNewQ({ question: '', questionEn: '', options: ['','','',''], optionsEn: ['','','',''], answer: 0 });
      const res = await coursesAPI.getOne(selectedCourse.id);
      setSelectedCourse(res.data.course);
    } catch (err) { addToast(err.response?.data?.error || t('error'), 'error'); }
  };

  const addQToQuiz = () => {
    if (!newQ.question.trim() || newQ.options.some(o => !o.trim())) { addToast(ar ? 'أكمل السؤال والخيارات' : 'Complete question and options', 'error'); return; }
    const q = { ...newQ, id: `q-${Date.now()}` };
    setNewQuiz(qz => ({ ...qz, questions: [...qz.questions, q] }));
    setNewQ({ question: '', questionEn: '', options: ['','','',''], optionsEn: ['','','',''], answer: 0 });
    addToast(ar ? 'تم إضافة السؤال' : 'Question added', 'info');
  };

  const addAssignment = async () => {
    if (!newAssignment.title.trim()) { addToast(ar ? 'أدخل عنوان الواجب' : 'Enter assignment title', 'error'); return; }
    try {
      await coursesAPI.addAssignment(selectedCourse.id, newAssignment);
      addToast(ar ? 'تم إضافة الواجب ✅' : 'Assignment added ✅');
      setNewAssignment({ title: '', titleEn: '', description: '', descriptionEn: '', dueDate: '' });
      const res = await coursesAPI.getOne(selectedCourse.id);
      setSelectedCourse(res.data.course);
    } catch (err) { addToast(err.response?.data?.error || t('error'), 'error'); }
  };

  const gradeSubmission = async (courseId, asnId, subId, grade, feedback) => {
    try {
      await coursesAPI.gradeSubmission(courseId, asnId, subId, { grade: parseInt(grade), feedback });
      addToast(ar ? 'تم التصحيح ✅' : 'Graded ✅');
      const res = await coursesAPI.getOne(courseId);
      setSelectedCourse(res.data.course);
    } catch (err) { addToast(t('error'), 'error'); }
  };

  const togglePublish = async (courseId, current) => {
    try {
      await coursesAPI.update(courseId, { isPublished: !current });
      addToast(ar ? (!current ? 'تم النشر! 🚀' : 'تم إلغاء النشر') : (!current ? 'Published! 🚀' : 'Unpublished'));
      await reload();
    } catch (err) { addToast(t('error'), 'error'); }
  };

  if (loading) return <Spinner />;

  // Instructor sidebar — NO certificates, NO achievements, NO leaderboard
  const sidebar = [
    ['mycourses',  '🎓', ar ? 'دوراتي' : 'My Courses'],
    ['create',     '➕', ar ? 'إنشاء دورة جديدة' : 'Create New Course'],
    ['content',    '📹', ar ? 'إدارة المحتوى' : 'Manage Content'],
    ['submissions','📝', ar ? 'تسليمات الطلاب' : 'Student Submissions'],
    ['overview',   '📊', ar ? 'إحصائياتي' : 'My Analytics'],
  ];

  return (
    <div className="dash-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">🎓</div>
          <span className="sidebar-logo-text">{ar ? 'المدرب' : 'Instructor'}</span>
        </div>
        <div className="sidebar-user">
          <div className="avatar" style={{ background: user?.color || '#3B82F6', width: 38, height: 38 }}>{user?.avatar || user?.name?.charAt(0)}</div>
          <div>
            <div className="sidebar-user-name">{user?.name}</div>
            <div className="sidebar-user-role" style={{ color: 'var(--primary)', fontSize: 11 }}>✓ {ar ? 'مدرب معتمد' : 'Certified Instructor'}</div>
          </div>
        </div>
        <div className="sidebar-section">{ar ? 'إدارة الدورات' : 'Course Management'}</div>
        {(sidebar||[]).map(([key, icon, label]) => (
          <div key={key} className={`sidebar-item ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>
            <span className="s-icon">{icon}</span><span>{label}</span>
          </div>
        ))}
      </aside>

      <main className="dash-content">
        {/* ── MY COURSES ── */}
        {tab === 'mycourses' && (
          <div className="fade-in">
            <div className="page-header">
              <h2 style={{ fontSize: 22, fontWeight: 800 }}>{ar ? <><span style={{ color: 'var(--primary)' }}>دوراتي</span> ({analytics?.courses?.length || 0})</> : <><span style={{ color: 'var(--primary)' }}>My Courses</span> ({analytics?.courses?.length || 0})</>}</h2>
              <button className="btn btn-primary btn-sm" onClick={() => setTab('create')}>+ {ar ? 'إنشاء دورة' : 'Create Course'}</button>
            </div>
            {!(analytics?.courses?.length)
              ? <EmptyState icon="🎓" title={ar ? 'لا توجد دورات بعد' : 'No courses yet'} sub={ar ? 'ابدأ بإنشاء دورتك الأولى' : 'Start by creating your first course'} />
              : <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {(analytics?.courses||[]).map(c => (
                  <div key={c.id} className="card">
                    <div style={{ padding: 16, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                      <div style={{ width: 56, height: 48, background: 'linear-gradient(135deg,#1e3a5f,#2563eb20)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', flexShrink: 0 }}>💻</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{ar ? c.title : (c.titleEn || c.title)}</div>
                        <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                          <span>👥 {c.studentsCount?.toLocaleString() || 0} {ar ? 'طالب' : 'students'}</span>
                          <span>⭐ {c.rating?.toFixed(1) || '–'}</span>
                          <span>💰 ${c.revenue?.toLocaleString() || 0}</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <span className={`badge ${c.isPublished ? 'badge-success' : 'badge-warning'}`}>{c.isPublished ? (ar ? 'منشور' : 'Published') : (ar ? 'مسودة' : 'Draft')}</span>
                        <button className="btn btn-primary btn-sm" onClick={() => selectCourse(c)}>📹 {ar ? 'إدارة المحتوى' : 'Manage Content'}</button>
                        <button className={`btn btn-sm ${c.isPublished ? 'btn-danger' : 'btn-success'}`} onClick={() => togglePublish(c.id, c.isPublished)}>
                          {c.isPublished ? (ar ? 'إلغاء النشر' : 'Unpublish') : (ar ? '🚀 نشر' : '🚀 Publish')}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            }
          </div>
        )}

        {/* ── CREATE COURSE ── */}
        {tab === 'create' && (
          <div className="fade-in" style={{ maxWidth: 700 }}>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 20 }}>➕ {ar ? 'إنشاء دورة جديدة' : 'Create New Course'}</h2>
            <div className="card">
              <div className="card-body">
                <form onSubmit={createCourse}>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">{ar ? 'عنوان الدورة (عربي)' : 'Course Title (Arabic)'} *</label>
                      <input className="form-control" value={newCourse.title} onChange={e => setNewCourse(c => ({ ...c, title: e.target.value }))} placeholder={ar ? 'مثال: React 19 من الصفر...' : 'e.g. React 19 from scratch...'} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Course Title (English)</label>
                      <input className="form-control" value={newCourse.titleEn} onChange={e => setNewCourse(c => ({ ...c, titleEn: e.target.value }))} placeholder="e.g. React 19 from scratch..." />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">{ar ? 'وصف الدورة (عربي)' : 'Description (Arabic)'} *</label>
                    <textarea className="form-control" rows={3} value={newCourse.description} onChange={e => setNewCourse(c => ({ ...c, description: e.target.value }))} style={{ resize: 'vertical' }} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description (English)</label>
                    <textarea className="form-control" rows={3} value={newCourse.descriptionEn} onChange={e => setNewCourse(c => ({ ...c, descriptionEn: e.target.value }))} style={{ resize: 'vertical' }} />
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">{ar ? 'السعر ($)' : 'Price ($)'}</label>
                      <input className="form-control" type="number" min="0" value={newCourse.price} onChange={e => setNewCourse(c => ({ ...c, price: +e.target.value }))} disabled={newCourse.isFree} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">{ar ? 'السعر الأصلي ($)' : 'Original Price ($)'}</label>
                      <input className="form-control" type="number" min="0" value={newCourse.originalPrice} onChange={e => setNewCourse(c => ({ ...c, originalPrice: +e.target.value }))} />
                    </div>
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">{ar ? 'المستوى' : 'Level'}</label>
                      <select className="form-control" value={newCourse.level} onChange={e => setNewCourse(c => ({ ...c, level: e.target.value }))}>
                        <option value="beginner">{ar ? 'مبتدئ' : 'Beginner'}</option>
                        <option value="intermediate">{ar ? 'متوسط' : 'Intermediate'}</option>
                        <option value="advanced">{ar ? 'متقدم' : 'Advanced'}</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">{ar ? 'أيقونة الدورة' : 'Course Icon'}</label>
                      <select className="form-control" value={newCourse.thumbnail} onChange={e => setNewCourse(c => ({ ...c, thumbnail: e.target.value }))}>
                        {['💻','🤖','📊','🎨','🔒','☁️','📱','📘','🚀','🔧','🎯','🌐','📐','🔬','💡'].map(em => <option key={em} value={em}>{em}</option>)}
                      </select>
                    </div>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer', marginBottom: 20, padding: 12, background: 'var(--bg-primary)', borderRadius: 8 }}>
                    <input type="checkbox" checked={newCourse.isFree} onChange={e => setNewCourse(c => ({ ...c, isFree: e.target.checked, price: e.target.checked ? 0 : 49 }))} />
                    <div>
                      <div style={{ fontWeight: 600 }}>{ar ? 'دورة مجانية' : 'Free Course'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{ar ? 'يمكن للجميع التسجيل بدون دفع' : 'Anyone can enroll without payment'}</div>
                    </div>
                  </label>

                  {/* Payout method — only shown for paid courses */}
                  {!newCourse.isFree && (
                    <div style={{ background: 'rgba(245,200,66,.06)', border: '2px solid rgba(245,200,66,.25)', borderRadius: 12, padding: 18, marginBottom: 20 }}>
                      <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                        💰 {ar ? 'طريقة استلام أرباح هذه الدورة' : 'How to receive your earnings for this course'}
                        <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--text-muted)' }}>({ar ? 'مطلوب للدورات المدفوعة' : 'Required for paid courses'})</span>
                      </div>
                      <div className="grid-2" style={{ marginBottom: 12 }}>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label">{ar ? 'طريقة الاستلام' : 'Payout Method'} *</label>
                          <select className="form-control" value={newCourse.payoutMethod} onChange={e => setNewCourse(c => ({ ...c, payoutMethod: e.target.value }))}>
                            <option value="paypal">💳 PayPal</option>
                            <option value="zain_cash">📱 Zain Cash</option>
                            <option value="qi_card">💳 Qi Card</option>
                            <option value="bank">{ar ? '🏦 تحويل بنكي' : '🏦 Bank Transfer'}</option>
                            <option value="western_union">🏦 Western Union</option>
                          </select>
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label">
                            {newCourse.payoutMethod === 'paypal' ? ar ? 'إيميل PayPal' : 'PayPal Email' :
                             newCourse.payoutMethod === 'zain_cash' ? ar ? 'رقم Zain Cash' : 'Zain Cash Number' :
                             newCourse.payoutMethod === 'qi_card' ? ar ? 'رقم Qi Card' : 'Qi Card Number' :
                             newCourse.payoutMethod === 'bank' ? ar ? 'رقم الحساب البنكي / IBAN' : 'Bank Account / IBAN' :
                             ar ? 'اسم المستلم + الدولة' : 'Receiver Name + Country'} *
                          </label>
                          <input className="form-control"
                            placeholder={
                              newCourse.payoutMethod === 'paypal' ? 'instructor@email.com' :
                              newCourse.payoutMethod === 'zain_cash' ? '+964 77X XXX XXXX' :
                              newCourse.payoutMethod === 'qi_card' ? '4XXX XXXX XXXX XXXX' :
                              newCourse.payoutMethod === 'bank' ? 'IQ29CENT000000XXXXXXXXXX' :
                              ar ? 'هدى عبد العظيم، البصرة، العراق' : 'Full Name, City, Country'
                            }
                            value={newCourse.payoutAccount}
                            onChange={e => setNewCourse(c => ({ ...c, payoutAccount: e.target.value }))}
                            required={!newCourse.isFree} />
                        </div>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.7 }}>
                        🔒 {ar
                          ? 'هذه المعلومات محفوظة بشكل آمن ولا تظهر للطلاب. ستستلم أرباحك (80% من سعر الدورة) عبر الطريقة المحددة بعد موافقة الإدارة على طلب السحب.'
                          : 'This info is stored securely and never shown to students. You will receive your earnings (80% of course price) via the selected method after admin approves your withdrawal request.'}
                      </div>
                    </div>
                  )}

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 13, fontSize: 15 }} disabled={saving}>
                    {saving ? (ar ? 'جاري الإنشاء...' : 'Creating...') : (ar ? '🚀 إنشاء الدورة' : '🚀 Create Course')}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ── MANAGE CONTENT ── */}
        {tab === 'content' && (
          <div className="fade-in">
            <div className="page-header">
              <h2 style={{ fontSize: 22, fontWeight: 800 }}>📹 {ar ? 'إدارة المحتوى' : 'Manage Content'}</h2>
              <select className="form-control" style={{ width: 300 }} value={selectedCourse?.id || ''}
                onChange={async e => { const c = analytics?.courses?.find(c => c.id === e.target.value); if (c) await selectCourse(c); else setSelectedCourse(null); }}>
                <option value="">{ar ? '← اختر دورة...' : '← Select course...'}</option>
                {(analytics?.courses || []).map(c => <option key={c.id} value={c.id}>{ar ? c.title : (c.titleEn || c.title)}</option>)}
              </select>
            </div>

            {!selectedCourse ? (
              <EmptyState icon="📹" title={ar ? 'اختر دورة من القائمة أعلاه' : 'Select a course from the dropdown above'} />
            ) : (
              <>
                {/* Sub-tabs */}
                <div className="tabs">
                  {[['sections', ar?'الوحدات والمحاضرات':'Sections & Lectures'],['quizzes', ar?'الاختبارات':'Quizzes'],['assignments', ar?'الواجبات':'Assignments']].map(([key, label]) => (
                    <button key={key} className={`tab ${contentTab === key ? 'active' : ''}`} onClick={() => setContentTab(key)}>{label}</button>
                  ))}
                </div>

                {/* SECTIONS & LECTURES */}
                {contentTab === 'sections' && (
                  <div>
                    {/* Add Section */}
                    <div className="card" style={{ marginBottom: 16 }}>
                      <div className="card-header"><span style={{ fontWeight: 700 }}>📂 {ar ? 'إضافة وحدة جديدة' : 'Add New Section'}</span></div>
                      <div className="card-body">
                        <div className="grid-2" style={{ marginBottom: 12 }}>
                          <input className="form-control" placeholder={ar ? 'عنوان الوحدة (عربي)' : 'Section title (Arabic)'} value={newSection.title} onChange={e => setNewSection(s => ({ ...s, title: e.target.value }))} />
                          <input className="form-control" placeholder="Section title (English)" value={newSection.titleEn} onChange={e => setNewSection(s => ({ ...s, titleEn: e.target.value }))} />
                        </div>
                        <button className="btn btn-primary btn-sm" onClick={addSection}>+ {ar ? 'إضافة الوحدة' : 'Add Section'}</button>
                      </div>
                    </div>

                    {/* Sections list */}
                    {!(selectedCourse.curriculum?.length)
                      ? <EmptyState icon="📂" title={ar ? 'لا توجد وحدات بعد' : 'No sections yet'} sub={ar ? 'أضف وحدة للبدء' : 'Add a section to get started'} />
                      : (selectedCourse?.curriculum||[]).map((sec, si) => (
                      <div key={sec.id} className="card" style={{ marginBottom: 12 }}>
                        <div style={{ padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', background: 'var(--bg-primary)' }}
                          onClick={() => setActiveSec(activeSec === sec.id ? null : sec.id)}>
                          <span style={{ fontWeight: 700 }}>📂 {si + 1}. {ar ? sec.title : (sec.titleEn || sec.title)}</span>
                          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                            <span className="badge badge-info">{(sec.lectures||[]).length} {ar?'محاضرة':'lec'}</span>
                            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{activeSec === sec.id ? '▲' : '▼'}</span>
                          </div>
                        </div>

                        {activeSec === sec.id && (
                          <div style={{ padding: 16 }}>
                            {/* Existing lectures */}
                             {(sec.lectures || []).map(lec => (
                              <div key={lec.id} style={{ padding:'10px', borderRadius:8, background:'var(--bg-primary)', marginBottom:8, border:'1px solid var(--border)' }}>
                                {editLec?.id === lec.id ? (
                                  <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                                    <div className="grid-2">
                                      <input className="form-control" value={editLec.title||''} onChange={e=>setEditLec(l=>({...l,title:e.target.value}))} placeholder={ar?'العنوان (عربي)':'Title (AR)'}/>
                                      <input className="form-control" value={editLec.titleEn||''} onChange={e=>setEditLec(l=>({...l,titleEn:e.target.value}))} placeholder="Title (EN)"/>
                                    </div>
                                    <div className="grid-2">
                                      <input className="form-control" value={editLec.duration||''} onChange={e=>setEditLec(l=>({...l,duration:e.target.value}))} placeholder={ar?'المدة (12:30)':'Duration'}/>
                                      <input className="form-control" value={editLec.videoUrl||''} onChange={e=>setEditLec(l=>({...l,videoUrl:e.target.value}))} placeholder="Video URL"/>
                                    </div>
                                    <label style={{ display:'flex', alignItems:'center', gap:8, fontSize:13, cursor:'pointer' }}>
                                      <input type="checkbox" checked={!!editLec.isFree} onChange={e=>setEditLec(l=>({...l,isFree:e.target.checked}))}/> {ar?'محاضرة مجانية':'Free lecture'}
                                    </label>
                                    <div style={{ display:'flex', gap:8 }}>
                                      <button className="btn btn-success btn-sm" onClick={saveEditLec}>💾 {ar?'حفظ':'Save'}</button>
                                      <button className="btn btn-outline btn-sm" onClick={()=>setEditLec(null)}>{ar?'إلغاء':'Cancel'}</button>
                                    </div>
                                  </div>
                                ) : (
                                  <div>
                                    <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                                      <span>🎬</span>
                                      <span style={{ flex:1, fontWeight:600, fontSize:13 }}>{ar?lec.title:(lec.titleEn||lec.title)}</span>
                                      <span style={{ color:'var(--text-muted)', fontSize:12 }}>{lec.duration}</span>
                                      {lec.isFree && <span className="badge badge-success" style={{ fontSize:10 }}>{ar?'مجاني':'Free'}</span>}
                                      <button className="btn btn-outline btn-sm" onClick={()=>setEditLec({...lec,secId:sec.id})} style={{ padding:'3px 8px',fontSize:11 }}>✏️</button>
                                      <button className="btn btn-danger btn-sm" onClick={()=>deleteLecture(sec.id,lec.id)} style={{ padding:'3px 8px',fontSize:11 }}>🗑</button>
                                    </div>
                                    {lec.videoUrl && (
                                      <div style={{ marginTop:8 }}>
                                        {lec.videoUrl.includes('youtube')||lec.videoUrl.includes('youtu.be')||lec.videoUrl.includes('embed') ? (
                                          <div style={{ position:'relative',paddingBottom:'40%',height:0,overflow:'hidden',borderRadius:8 }}>
                                            <iframe src={lec.videoUrl.includes('embed/')?lec.videoUrl:lec.videoUrl.replace('watch?v=','embed/').replace('youtu.be/','www.youtube.com/embed/')}
                                              style={{ position:'absolute',top:0,left:0,width:'100%',height:'100%',border:'none',borderRadius:8 }} allowFullScreen title={lec.title}/>
                                          </div>
                                        ) : lec.videoUrl.startsWith('/uploads/') ? (
                                          <video controls style={{ width:'100%',maxHeight:200,borderRadius:8,background:'#000' }}>
                                            <source src={`${process.env.REACT_APP_BACKEND_URL || (window.location.hostname === "localhost" ? "http://localhost:3002" : "")}${lec.videoUrl}`}/>
                                          </video>
                                        ) : (
                                          <a href={lec.videoUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm" style={{ fontSize:11 }}>▶ {ar?'فتح':'Open'}</a>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))})}

                            {/* Add Lecture form */}
                            <div style={{ marginTop: 14, padding: 14, background: 'var(--bg-secondary)', borderRadius: 8, border: '1px dashed var(--border)' }}>
                              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 12, color: 'var(--primary)' }}>+ {ar ? 'إضافة محاضرة' : 'Add Lecture'}</div>
                              <div className="grid-2" style={{ marginBottom: 10 }}>
                                <input className="form-control" placeholder={ar?'عنوان المحاضرة (عربي)':'Lecture title (AR)'} value={newLecture.title} onChange={e => setNewLecture(l => ({ ...l, title: e.target.value }))} />
                                <input className="form-control" placeholder="Lecture title (EN)" value={newLecture.titleEn} onChange={e => setNewLecture(l => ({ ...l, titleEn: e.target.value }))} />
                              </div>
                              <div className="grid-2" style={{ marginBottom: 10 }}>
                                <input className="form-control" placeholder={ar?'المدة (مثال: 12:30)':'Duration (e.g. 12:30)'} value={newLecture.duration} onChange={e => setNewLecture(l => ({ ...l, duration: e.target.value }))} />
                                <select className="form-control" value={newLecture.videoType} onChange={e => setNewLecture(l => ({ ...l, videoType: e.target.value }))}>
                                  <option value="url">{ar?'رابط فيديو (YouTube/Vimeo)':'Video URL (YouTube/Vimeo)'}</option>
                                  <option value="upload">{ar?'رفع ملف فيديو (MP4...)':'Upload video file (MP4...)'}</option>
                                </select>
                              </div>
                              {newLecture.videoType === 'url'
                                ? <input className="form-control" style={{ marginBottom: 10 }} placeholder="https://youtube.com/watch?v=..." value={newLecture.videoUrl} onChange={e => setNewLecture(l => ({ ...l, videoUrl: e.target.value }))} />
                                : <input type="file" accept="video/*,.mp4,.mkv,.avi" className="form-control" style={{ marginBottom: 10 }} onChange={e => setLectureFile(e.target.files[0])} />
                              }
                              <div style={{ marginBottom: 12 }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                                  <input type="checkbox" checked={newLecture.isFree} onChange={e => setNewLecture(l => ({ ...l, isFree: e.target.checked }))} />
                                  {ar ? 'محاضرة مجانية (مرئية للجميع بدون اشتراك)' : 'Free preview (visible without enrollment)'}
                                </label>
                              </div>
                              <button className="btn btn-primary btn-sm" onClick={() => addLecture(sec.id)} disabled={saving}>
                                {saving ? (ar?'جاري الحفظ...':'Saving...') : (ar?'+ إضافة المحاضرة':'+ Add Lecture')}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* QUIZZES */}
                {contentTab === 'quizzes' && (
                  <div>
                    {/* Existing quizzes */}
                    {(selectedCourse.quizzes || []).length > 0 && (
                      <div className="card" style={{ marginBottom: 16 }}>
                        <div className="card-header"><span style={{ fontWeight: 700 }}>📋 {ar ? 'الاختبارات الحالية' : 'Current Quizzes'} ({selectedCourse.quizzes.length})</span></div>
                        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {(selectedCourse?.quizzes||[]).map(qz => (
                            <div key={qz.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--bg-primary)', borderRadius: 8 }}>
                              <div>
                                <div style={{ fontWeight: 600, fontSize: 13 }}>❓ {ar ? qz.title : (qz.titleEn || qz.title)}</div>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{(qz.questions||[]).length} {ar?'سؤال':'questions'}</div>
                              </div>
                              <span className="badge badge-success">{ar?'نشط':'Active'}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Add Quiz */}
                    <div className="card">
                      <div className="card-header"><span style={{ fontWeight: 700 }}>➕ {ar ? 'إنشاء اختبار جديد' : 'Create New Quiz'}</span></div>
                      <div className="card-body">
                        <div className="grid-2" style={{ marginBottom: 14 }}>
                          <input className="form-control" placeholder={ar?'عنوان الاختبار (عربي)':'Quiz title (Arabic)'} value={newQuiz.title} onChange={e => setNewQuiz(q => ({ ...q, title: e.target.value }))} />
                          <input className="form-control" placeholder="Quiz title (English)" value={newQuiz.titleEn} onChange={e => setNewQuiz(q => ({ ...q, titleEn: e.target.value }))} />
                        </div>

                        {/* Questions added so far */}
                        {newQuiz.questions.length > 0 && (
                          <div style={{ marginBottom: 14, padding: 12, background: 'var(--bg-primary)', borderRadius: 8 }}>
                            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--success)' }}>✅ {newQuiz.questions.length} {ar?'سؤال مضاف':'questions added'}</div>
                            {newQuiz.questions.map((q, i) => (
                              <div key={q.id} style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{i+1}. {q.question}</div>
                            ))}
                          </div>
                        )}

                        {/* Add question form */}
                        <div style={{ padding: 14, background: 'var(--bg-secondary)', borderRadius: 8, border: '1px dashed var(--border)', marginBottom: 14 }}>
                          <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>➕ {ar?'إضافة سؤال':'Add Question'}</div>
                          <div className="grid-2" style={{ marginBottom: 10 }}>
                            <input className="form-control" placeholder={ar?'السؤال (عربي)':'Question (Arabic)'} value={newQ.question} onChange={e => setNewQ(q => ({ ...q, question: e.target.value }))} />
                            <input className="form-control" placeholder="Question (English)" value={newQ.questionEn} onChange={e => setNewQ(q => ({ ...q, questionEn: e.target.value }))} />
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
                            {newQ.options.map((opt, oi) => (
                              <div key={oi} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                <input type="radio" name="correctAnswer" checked={newQ.answer === oi} onChange={() => setNewQ(q => ({ ...q, answer: oi }))} title={ar?'الإجابة الصحيحة':'Correct answer'} />
                                <input className="form-control" style={{ fontSize: 12 }} placeholder={`${ar?'خيار':'Option'} ${String.fromCharCode(65+oi)} ${oi===newQ.answer?'✓':''}`} value={opt} onChange={e => { const opts=[...newQ.options]; opts[oi]=e.target.value; setNewQ(q=>({...q,options:opts})); }} />
                              </div>
                            ))}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8 }}>
                            {ar?'اختر الإجابة الصحيحة بالضغط على الدائرة بجانب الخيار':'Select the correct answer by clicking the radio button'}
                          </div>
                          <button className="btn btn-outline btn-sm" onClick={addQToQuiz}>{ar?'+ إضافة هذا السؤال':'+ Add this Question'}</button>
                        </div>

                        <button className="btn btn-primary btn-sm" onClick={addQuizWithQ} disabled={!newQuiz.title.trim() || newQuiz.questions.length === 0}>
                          {ar?`💾 حفظ الاختبار (${newQuiz.questions.length} سؤال)`:`💾 Save Quiz (${newQuiz.questions.length} questions)`}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ASSIGNMENTS */}
                {contentTab === 'assignments' && (
                  <div>
                    {/* Existing */}
                    {(selectedCourse.assignments || []).length > 0 && (
                      <div className="card" style={{ marginBottom: 16 }}>
                        <div className="card-header"><span style={{ fontWeight: 700 }}>📋 {ar?'الواجبات الحالية':'Current Assignments'} ({selectedCourse.assignments.length})</span></div>
                        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {(selectedCourse?.assignments||[]).map(asn => (
                            <div key={asn.id} style={{ padding: '10px 14px', background: 'var(--bg-primary)', borderRadius: 8 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                <div style={{ fontWeight: 600, fontSize: 13 }}>📝 {ar ? asn.title : (asn.titleEn || asn.title)}</div>
                                <span className="badge badge-info">{(asn.submissions||[]).length} {ar?'تسليم':'submissions'}</span>
                              </div>
                              {asn.dueDate && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>📅 {new Date(asn.dueDate).toLocaleDateString()}</div>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Add Assignment */}
                    <div className="card">
                      <div className="card-header"><span style={{ fontWeight: 700 }}>➕ {ar?'إضافة واجب جديد':'Add New Assignment'}</span></div>
                      <div className="card-body">
                        <div className="grid-2" style={{ marginBottom: 10 }}>
                          <input className="form-control" placeholder={ar?'عنوان الواجب (عربي)':'Assignment title (AR)'} value={newAssignment.title} onChange={e => setNewAssignment(a => ({ ...a, title: e.target.value }))} />
                          <input className="form-control" placeholder="Assignment title (EN)" value={newAssignment.titleEn} onChange={e => setNewAssignment(a => ({ ...a, titleEn: e.target.value }))} />
                        </div>
                        <div className="grid-2" style={{ marginBottom: 10 }}>
                          <textarea className="form-control" rows={3} placeholder={ar?'وصف الواجب (عربي)':'Description (AR)'} value={newAssignment.description} onChange={e => setNewAssignment(a => ({ ...a, description: e.target.value }))} style={{ resize:'vertical' }} />
                          <textarea className="form-control" rows={3} placeholder="Description (EN)" value={newAssignment.descriptionEn} onChange={e => setNewAssignment(a => ({ ...a, descriptionEn: e.target.value }))} style={{ resize:'vertical' }} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">{ar?'تاريخ التسليم':'Due Date'}</label>
                          <input type="date" className="form-control" value={newAssignment.dueDate} onChange={e => setNewAssignment(a => ({ ...a, dueDate: e.target.value }))} />
                        </div>
                        <button className="btn btn-primary btn-sm" onClick={addAssignment}>+ {ar?'إضافة الواجب':'Add Assignment'}</button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ── STUDENT SUBMISSIONS ── */}
        {tab === 'submissions' && (
          <div className="fade-in">
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 20 }}>📝 {ar?'تسليمات الطلاب':'Student Submissions'}</h2>
            <div style={{ marginBottom: 16 }}>
              <select className="form-control" style={{ maxWidth: 320 }} value={selectedCourse?.id || ''}
                onChange={async e => { const c = analytics?.courses?.find(c => c.id === e.target.value); if (c) await selectCourse(c); }}>
                <option value="">{ar?'اختر دورة...':'Select course...'}</option>
                {(analytics?.courses||[]).map(c => <option key={c.id} value={c.id}>{ar?c.title:(c.titleEn||c.title)}</option>)}
              </select>
            </div>
            {!selectedCourse
              ? <EmptyState icon="📝" title={ar?'اختر دورة أولاً':'Select a course first'} />
              : !(selectedCourse.assignments?.length)
              ? <EmptyState icon="📝" title={ar?'لا توجد واجبات في هذه الدورة':'No assignments in this course'} />
              : (selectedCourse?.assignments||[]).map(asn => (
                <div key={asn.id} className="card" style={{ marginBottom: 14 }}>
                  <div className="card-header">
                    <span style={{ fontWeight: 700 }}>📝 {ar?asn.title:(asn.titleEn||asn.title)}</span>
                    <span className="badge badge-info">{(asn.submissions||[]).length} {ar?'تسليم':'submissions'}</span>
                  </div>
                  {!(asn.submissions?.length)
                    ? <div className="card-body"><p style={{ color:'var(--text-muted)',fontSize:13 }}>{ar?'لا توجد تسليمات بعد':'No submissions yet'}</p></div>
                    : <div className="table-wrapper">
                      <table className={`table ${!ar?'en':''}`}>
                        <thead><tr>
                          <th>{ar?'الطالب':'Student'}</th>
                          <th>{ar?'الملاحظة':'Note'}</th>
                          <th>{ar?'الملف':'File'}</th>
                          <th>{ar?'تاريخ التسليم':'Submitted'}</th>
                          <th>{ar?'الدرجة':'Grade'}</th>
                          <th>{ar?'تصحيح':'Grade it'}</th>
                        </tr></thead>
                        <tbody>
                          {(asn?.submissions||[]).map(sub => (
                            <SubmissionRow key={sub.id} sub={sub} asn={asn} courseId={selectedCourse.id} ar={ar} onGrade={gradeSubmission} />
                          ))}
                        </tbody>
                      </table>
                    </div>
                  }
                </div>
              ))
            }
          </div>
        )}

        {/* ── ANALYTICS ── */}
        {tab === 'overview' && (
          <div className="fade-in">
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 20 }}>📊 {ar?'إحصائياتي':'My Analytics'}</h2>
            <div className="stats-grid">
              <StatCard icon="💰" value={`$${(analytics?.totalRevenue||0).toLocaleString()}`} label={ar?'إجمالي الإيرادات':'Total Revenue'} bg="rgba(245,200,66,.1)" color="var(--primary)" />
              <StatCard icon="👥" value={(analytics?.totalStudents||0).toLocaleString()} label={ar?'إجمالي الطلاب':'Total Students'} bg="rgba(20,184,166,.1)" color="var(--accent)" />
              <StatCard icon="⭐" value={(analytics?.averageRating||0).toFixed(1)} label={ar?'متوسط التقييم':'Avg Rating'} bg="rgba(249,115,22,.1)" color="var(--warning)" />
              <StatCard icon="🎓" value={analytics?.publishedCourses||0} label={ar?'دورات منشورة':'Published'} bg="rgba(139,92,246,.1)" color="var(--purple)" />
            </div>
            <div className="card">
              <div className="card-header"><span style={{ fontWeight:700 }}>{ar?'تفاصيل الدورات':'Course Details'}</span></div>
              <div className="table-wrapper">
                <table className={`table ${!ar?'en':''}`}>
                  <thead><tr>
                    <th>{ar?'الدورة':'Course'}</th>
                    <th>{ar?'الطلاب':'Students'}</th>
                    <th>{ar?'التقييم':'Rating'}</th>
                    <th>{ar?'الإيرادات':'Revenue'}</th>
                    <th>{ar?'الحالة':'Status'}</th>
                  </tr></thead>
                  <tbody>
                    {(analytics?.courses||[]).map(c => (
                      <tr key={c.id}>
                        <td style={{ fontWeight:600,fontSize:13 }}>{ar?c.title:(c.titleEn||c.title)}</td>
                        <td>{c.studentsCount?.toLocaleString()}</td>
                        <td><span style={{ color:'#f59e0b' }}>★ {c.rating?.toFixed(1)||'–'}</span></td>
                        <td style={{ color:'var(--success)',fontWeight:700 }}>${c.revenue?.toLocaleString()||0}</td>
                        <td><span className={`badge ${c.isPublished?'badge-success':'badge-warning'}`}>{c.isPublished?(ar?'منشور':'Published'):(ar?'مسودة':'Draft')}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── BLOG ── */}
        {tab==='blog' && (
          <InstructorBlogTab ar={ar} addToast={addToast} userId={user?.id} />
        )}

        {/* ── WALLET ── */}
        {tab==='wallet' && (
          <WalletTab ar={ar} wallet={wallet} withdrawals={withdrawals} wdForm={wdForm} setWDForm={setWDForm} requestWithdrawal={requestWithdrawal} />
        )}
      </main>
    </div>
  );
}

// ── Submission Row with grade input ─────────────────────────────
function SubmissionRow({ sub, asn, courseId, ar, onGrade }) {
  const [grade, setGrade] = useState(sub.grade ?? '');
  const [feedback, setFeedback] = useState(sub.feedback || '');
  const [saving, setSaving] = useState(false);

  const doGrade = async () => {
    if (grade === '' || grade < 0 || grade > 100) return;
    setSaving(true);
    await onGrade(courseId, asn.id, sub.id, grade, feedback);
    setSaving(false);
  };

  return (
    <tr>
      <td style={{ fontWeight:600,fontSize:13 }}>{sub.userName || sub.userId}</td>
      <td style={{ fontSize:12,color:'var(--text-muted)',maxWidth:160 }}>{sub.note || '–'}</td>
      <td>{sub.fileUrl ? <a href={`${process.env.REACT_APP_BACKEND_URL || (window.location.hostname === "localhost" ? "http://localhost:3002" : "")}${sub.fileUrl}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm" style={{ fontSize:11 }}>📄 {ar?'تحميل':'Download'}</a> : '–'}</td>
      <td style={{ fontSize:11 }}>{new Date(sub.submittedAt).toLocaleDateString(ar?'ar-IQ':'en-US')}</td>
      <td>{sub.grade !== null && sub.grade !== undefined ? <span className="badge badge-success">{sub.grade}/100</span> : <span className="badge badge-warning">–</span>}</td>
      <td>
        {sub.grade !== null && sub.grade !== undefined
          ? <span style={{ fontSize:11,color:'var(--success)' }}>✅ {ar?'تم التصحيح':'Graded'}</span>
          : <div style={{ display:'flex',gap:4,alignItems:'center' }}>
            <input type="number" min="0" max="100" className="form-control" style={{ width:64,padding:'4px 8px',fontSize:12 }} placeholder="0-100" value={grade} onChange={e=>setGrade(e.target.value)} />
            <button className="btn btn-success btn-sm" onClick={doGrade} disabled={saving}>{saving?(ar?'...':'...'):(ar?'حفظ':'Save')}</button>
          </div>
        }
      </td>
    </tr>
  );
}

// ── Instructor Blog Tab ─────────────────────────────────────────
function InstructorBlogTab({ ar, addToast, userId }) {
  const [posts, setPosts]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editPost, setEditPost] = useState(null);
  const [form, setForm] = useState({ title:'', titleEn:'', excerpt:'', excerptEn:'', content:'', contentEn:'', thumbnail:'📝', readTime:5, isPublished:true });

  const load = () => blogAPI.getAll().then(r => setPosts((r.data.posts||[]).filter(p=>p.authorId===userId))).finally(()=>setLoading(false));
  useEffect(()=>{ load(); },[]);

  const save = async () => {
    if (!form.title.trim()) return addToast(ar?'العنوان مطلوب':'Title required','error');
    try {
      if (editPost) { await blogManageAPI.update(editPost.id, form); addToast(ar?'تم التحديث':'Updated'); }
      else { await blogManageAPI.create(form); addToast(ar?'تم نشر المقال 📰':'Article published 📰'); }
      setShowForm(false); setEditPost(null);
      setForm({ title:'', titleEn:'', excerpt:'', excerptEn:'', content:'', contentEn:'', thumbnail:'📝', readTime:5, isPublished:true });
      load();
    } catch(err) { addToast(err.response?.data?.error||'Error','error'); }
  };

  const del = async (id) => {
    if (!window.confirm(ar?'حذف المقال؟':'Delete?')) return;
    try { await blogManageAPI.delete(id); addToast(ar?'تم الحذف':'Deleted'); load(); }
    catch { addToast('Error','error'); }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <h2 style={{fontSize:22,fontWeight:800}}>📰 {ar?'مقالاتي':'My Articles'} ({(posts||[]).length})</h2>
        <button className="btn btn-primary btn-sm" onClick={()=>{setShowForm(!showForm);setEditPost(null);setForm({title:'',titleEn:'',excerpt:'',excerptEn:'',content:'',contentEn:'',thumbnail:'📝',readTime:5,isPublished:true});}}>
          {showForm?(ar?'إلغاء':'Cancel'):`+ ${ar?'مقال جديد':'New Article'}`}
        </button>
      </div>
      {showForm && (
        <div className="card" style={{marginBottom:20}}>
          <div className="card-header"><span style={{fontWeight:700}}>{editPost?(ar?'تعديل':'Edit'):(ar?'مقال جديد':'New Article')}</span></div>
          <div className="card-body">
            <div className="grid-2" style={{marginBottom:12}}>
              <div className="form-group"><label className="form-label">{ar?'العنوان (عربي)':'Title (AR)'} *</label><input className="form-control" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/></div>
              <div className="form-group"><label className="form-label">Title (EN)</label><input className="form-control" value={form.titleEn} onChange={e=>setForm(f=>({...f,titleEn:e.target.value}))}/></div>
            </div>
            <div className="form-group"><label className="form-label">{ar?'ملخص (عربي)':'Excerpt (AR)'}</label><textarea className="form-control" rows={2} value={form.excerpt} onChange={e=>setForm(f=>({...f,excerpt:e.target.value}))} style={{resize:'vertical'}}/></div>
            <div className="form-group"><label className="form-label">{ar?'محتوى المقال (عربي)':'Content (AR)'}</label><textarea className="form-control" rows={5} value={form.content} onChange={e=>setForm(f=>({...f,content:e.target.value}))} style={{resize:'vertical'}} placeholder={ar?'اكتب محتوى المقال...':'Write content...'}/></div>
            <div className="grid-2" style={{marginBottom:12}}>
              <div className="form-group"><label className="form-label">{ar?'أيقونة':'Icon'}</label>
                <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                  {['📝','💡','🔧','📊','🤖','🎯','🚀','📱'].map(ic=>(
                    <div key={ic} onClick={()=>setForm(f=>({...f,thumbnail:ic}))} style={{width:34,height:34,borderRadius:8,border:`2px solid ${form.thumbnail===ic?'var(--primary)':'var(--border)'}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:17,cursor:'pointer'}}>{ic}</div>
                  ))}
                </div>
              </div>
              <div className="form-group"><label className="form-label">{ar?'وقت القراءة (دقيقة)':'Read Time (min)'}</label><input className="form-control" type="number" min="1" value={form.readTime} onChange={e=>setForm(f=>({...f,readTime:+e.target.value}))}/></div>
            </div>
            <label style={{display:'flex',alignItems:'center',gap:8,fontSize:13,cursor:'pointer',marginBottom:14}}>
              <input type="checkbox" checked={form.isPublished} onChange={e=>setForm(f=>({...f,isPublished:e.target.checked}))}/> {ar?'نشر فوراً':'Publish immediately'}
            </label>
            <div style={{display:'flex',gap:8}}>
              <button className="btn btn-primary btn-sm" onClick={save}>{ar?'💾 حفظ ونشر':'💾 Save'}</button>
              <button className="btn btn-outline btn-sm" onClick={()=>setShowForm(false)}>{ar?'إلغاء':'Cancel'}</button>
            </div>
          </div>
        </div>
      )}
      {loading ? <div style={{textAlign:'center',padding:30}}>⏳</div> : (posts||[]).length===0 ? (
        <div style={{textAlign:'center',padding:40,color:'var(--text-muted)'}}><div style={{fontSize:'2.5rem',marginBottom:10}}>📝</div><p>{ar?'لا توجد مقالات بعد. ابدأ بكتابة مقالك الأول!':'No articles yet. Write your first!'}</p></div>
      ) : (
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          {(posts||[]).map(post=>(
            <div key={post.id} className="card">
              <div style={{padding:'14px 16px',display:'flex',gap:12,alignItems:'center'}}>
                <span style={{fontSize:'1.6rem'}}>{post.thumbnail||'📝'}</span>
                <div style={{flex:1}}>
                  <div style={{fontWeight:700,fontSize:14}}>{post.title}</div>
                  <div style={{fontSize:11,color:'var(--text-muted)'}}>{post.readTime} {ar?'دقيقة':'min'} · {new Date(post.createdAt).toLocaleDateString(ar?'ar-IQ':'en-US')}</div>
                </div>
                <span className={`badge ${post.isPublished?'badge-success':'badge-warning'}`}>{post.isPublished?(ar?'منشور':'Published'):(ar?'مسودة':'Draft')}</span>
                <button className="btn btn-outline btn-sm" onClick={()=>{setEditPost(post);setForm({title:post.title||'',titleEn:post.titleEn||'',excerpt:post.excerpt||'',excerptEn:post.excerptEn||'',content:post.content||'',contentEn:post.contentEn||'',thumbnail:post.thumbnail||'📝',readTime:post.readTime||5,isPublished:post.isPublished!==false});setShowForm(true);}}>✏️</button>
                <button className="btn btn-danger btn-sm" onClick={()=>del(post.id)}>🗑</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Wallet Tab Component ─────────────────────────────────────────
function WalletTab({ ar, wallet, withdrawals, wdForm, setWDForm, requestWithdrawal }) {
  const payMethodLabels = { paypal:'PayPal', zain_cash:'Zain Cash', qi_card:'Qi Card', bank:ar?'تحويل بنكي':'Bank Transfer', western_union:'Western Union' };
  const statusBadge = { pending:'badge-warning', approved:'badge-info', paid:'badge-success', rejected:'badge-danger' };
  const statusLabel = { pending:ar?'بانتظار الموافقة':'Pending', approved:ar?'موافق عليه':'Approved', paid:ar?'تم الدفع':'Paid', rejected:ar?'مرفوض':'Rejected' };

  if (!wallet) return <div style={{textAlign:'center',padding:40,color:'var(--text-muted)'}}>⏳ {ar?'جاري التحميل...':'Loading...'}</div>;

  return (
    <div className="fade-in">
      <h2 style={{ fontSize:22, fontWeight:800, marginBottom:20 }}>💰 {ar?'محفظتي وسحب الأرباح':'My Wallet & Withdrawals'}</h2>

      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom:24 }}>
        {[
          ['💵', `$${wallet.balance.toFixed(2)}`, ar?'الرصيد المتاح للسحب':'Available Balance', 'rgba(245,200,66,.12)', 'var(--primary)'],
          ['📈', `$${wallet.totalRevenue.toFixed(2)}`, ar?'إجمالي الأرباح المُكتسبة':'Total Earnings', 'rgba(16,185,129,.12)', 'var(--success)'],
          ['📤', `$${wallet.totalWithdrawn.toFixed(2)}`, ar?'إجمالي المسحوب':'Total Withdrawn', 'rgba(59,130,246,.12)', 'var(--info)'],
          ['⏳', `$${(wallet.pendingRevenue||0).toFixed(2)}`, ar?'طلبات سحب معلّقة':'Pending Withdrawals', 'rgba(249,115,22,.12)', 'var(--warning)'],
        ].map(([icon,val,label,bg,color])=>(
          <div key={label} className="stat-card">
            <div className="stat-icon" style={{background:bg}}><span>{icon}</span></div>
            <div className="stat-info"><h3 style={{color}}>{val}</h3><p>{label}</p></div>
          </div>
        ))}
      </div>

      {/* Withdrawal Request */}
      <div className="card" style={{ marginBottom:20, borderColor: wallet.balance > 0 ? 'rgba(245,200,66,.3)' : 'var(--border)' }}>
        <div className="card-header">
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <span style={{fontWeight:800,fontSize:16}}>📤 {ar?'طلب سحب الأرباح':'Request Withdrawal'}</span>
            {wallet.balance > 0 && <span className="badge badge-success">{ar?`$${wallet.balance.toFixed(2)} متاح`:`$${wallet.balance.toFixed(2)} available`}</span>}
          </div>
        </div>
        <div className="card-body">
          {wallet.balance <= 0 ? (
            <div style={{textAlign:'center',padding:'24px 0',color:'var(--text-muted)'}}>
              <div style={{fontSize:'3rem',marginBottom:12,opacity:.5}}>💳</div>
              <h4 style={{marginBottom:8}}>{ar?'لا يوجد رصيد للسحب حالياً':'No balance to withdraw yet'}</h4>
              <p style={{fontSize:13,lineHeight:1.7}}>
                {ar?'عندما يشترك الطلاب في دوراتك المدفوعة، ستُضاف أرباحك (80% من سعر الدورة) هنا تلقائياً. يمكنك طلب السحب في أي وقت.':'When students enroll in your paid courses, your earnings (80% of course price) will appear here automatically.'}
              </p>
            </div>
          ) : (
            <>
              {/* How much */}
              <div className="grid-2" style={{marginBottom:16}}>
                <div className="form-group" style={{margin:0}}>
                  <label className="form-label">{ar?'💵 المبلغ المراد سحبه ($)':'💵 Amount to Withdraw ($)'} *</label>
                  <input className="form-control" type="number" min="5" max={wallet.balance} step="0.01"
                    placeholder={ar?`أقل مبلغ $5 — أكثر $${wallet.balance.toFixed(2)}`:`Min $5 — Max $${wallet.balance.toFixed(2)}`}
                    value={wdForm.amount} onChange={e=>setWDForm(f=>({...f,amount:e.target.value}))}/>
                  {wdForm.amount && +wdForm.amount > wallet.balance && (
                    <div style={{fontSize:11,color:'var(--danger)',marginTop:4}}>⚠️ {ar?'يتجاوز رصيدك':'Exceeds balance'}</div>
                  )}
                  {/* Quick fill buttons */}
                  <div style={{display:'flex',gap:6,marginTop:8,flexWrap:'wrap'}}>
                    {[25,50,100,'all'].map(v=>(
                      <button key={v} type="button" className="btn btn-outline btn-sm" style={{fontSize:11,padding:'4px 10px'}}
                        onClick={()=>setWDForm(f=>({...f,amount: v==='all'?wallet.balance.toFixed(2):Math.min(v,wallet.balance).toFixed(2)}))}>
                        {v==='all'?(ar?'كل الرصيد':'All'):(`$${Math.min(+v,wallet.balance).toFixed(0)}`)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="form-group" style={{margin:0}}>
                  <label className="form-label">{ar?'🏦 طريقة استلام المبلغ':'🏦 How to Receive Money'} *</label>
                  <select className="form-control" value={wdForm.method} onChange={e=>setWDForm(f=>({...f,method:e.target.value,accountDetails:''}))}>
                    <option value="paypal">💳 PayPal</option>
                    <option value="zain_cash">📱 Zain Cash</option>
                    <option value="qi_card">💳 Qi Card</option>
                    <option value="bank">{ar?'🏦 تحويل بنكي':'🏦 Bank Transfer'}</option>
                    <option value="western_union">🏦 Western Union</option>
                  </select>
                </div>
              </div>

              {/* Account details */}
              <div className="form-group" style={{marginBottom:16}}>
                <label className="form-label">
                  {wdForm.method==='paypal' ? (ar?'📧 إيميل PayPal الخاص بك':'📧 Your PayPal Email') :
                   wdForm.method==='zain_cash' ? (ar?'📱 رقم هاتف Zain Cash':'📱 Zain Cash Phone Number') :
                   wdForm.method==='qi_card' ? (ar?'💳 رقم بطاقة Qi Card (16 رقم)':'💳 Qi Card Number (16 digits)') :
                   wdForm.method==='bank' ? (ar?'🏦 رقم الحساب البنكي أو IBAN':'🏦 Bank Account Number or IBAN') :
                   (ar?'🏦 اسم المستلم الكامل + المدينة + الدولة':'🏦 Full Receiver Name + City + Country')} *
                </label>
                <input className="form-control" style={{fontSize:14}}
                  placeholder={
                    wdForm.method==='paypal' ? 'instructor@gmail.com' :
                    wdForm.method==='zain_cash' ? '+964 771 234 5678' :
                    wdForm.method==='qi_card' ? '4556 7890 1234 5678' :
                    wdForm.method==='bank' ? 'IQ29CENT000000XXXXXXXXXX' :
                    ar?'هدى عبد العظيم، البصرة، العراق':'Huda Elmuthefer, Basra, Iraq'
                  }
                  value={wdForm.accountDetails}
                  onChange={e=>setWDForm(f=>({...f,accountDetails:e.target.value}))}/>
                {/* Helper notes */}
                {wdForm.method==='western_union' && (
                  <div style={{fontSize:11,color:'var(--info)',marginTop:5}}>
                    💡 {ar?'الأدمن سيتواصل معك عبر واتساب بعد الموافقة لإتمام التحويل.':'Admin will contact you via WhatsApp after approval to complete the transfer.'}
                  </div>
                )}
                {wdForm.method==='bank' && (
                  <div style={{fontSize:11,color:'var(--info)',marginTop:5}}>
                    💡 {ar?'تأكد من صحة رقم IBAN — يبدأ برمز دولتك (IQ للعراق).':'Ensure IBAN is correct — starts with country code (IQ for Iraq).'}
                  </div>
                )}
              </div>

              {/* Summary box */}
              {wdForm.amount && wdForm.accountDetails && +wdForm.amount > 0 && +wdForm.amount <= wallet.balance && (
                <div style={{background:'rgba(16,185,129,.08)',border:'1px solid rgba(16,185,129,.25)',borderRadius:10,padding:'14px 16px',marginBottom:16}}>
                  <div style={{fontWeight:700,fontSize:13,marginBottom:8,color:'var(--success)'}}>✅ {ar?'ملخص طلب السحب':'Withdrawal Summary'}</div>
                  <div style={{display:'flex',flexDirection:'column',gap:5,fontSize:13}}>
                    <div style={{display:'flex',justifyContent:'space-between'}}><span style={{color:'var(--text-muted)'}}>{ar?'المبلغ المطلوب':'Amount'}</span><strong>${(+wdForm.amount).toFixed(2)}</strong></div>
                    <div style={{display:'flex',justifyContent:'space-between'}}><span style={{color:'var(--text-muted)'}}>{ar?'الطريقة':'Method'}</span><strong>{payMethodLabels[wdForm.method]}</strong></div>
                    <div style={{display:'flex',justifyContent:'space-between'}}><span style={{color:'var(--text-muted)'}}>{ar?'الحساب':'Account'}</span><strong style={{maxWidth:200,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{wdForm.accountDetails}</strong></div>
                    <div style={{display:'flex',justifyContent:'space-between',paddingTop:6,borderTop:'1px solid rgba(16,185,129,.2)'}}><span style={{color:'var(--text-muted)'}}>{ar?'الرصيد بعد السحب':'Balance after'}</span><strong style={{color:'var(--primary)'}}>${(wallet.balance - +wdForm.amount).toFixed(2)}</strong></div>
                  </div>
                </div>
              )}

              <button className="btn btn-primary" style={{width:'100%',justifyContent:'center',padding:14,fontSize:15}}
                onClick={requestWithdrawal}
                disabled={!wdForm.amount||+wdForm.amount<=0||+wdForm.amount>wallet.balance||!wdForm.accountDetails}>
                📤 {ar?`إرسال طلب سحب $${(+wdForm.amount||0).toFixed(2)}`:`Request Withdrawal $${(+wdForm.amount||0).toFixed(2)}`}
              </button>
              <div style={{fontSize:11,color:'var(--text-muted)',textAlign:'center',marginTop:8}}>
                {ar?'⏱️ يُراجع الأدمن الطلبات خلال 24-48 ساعة':'⏱️ Admin reviews requests within 24-48 hours'}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Withdrawal History */}
      {withdrawals?.length > 0 && (
        <div className="card" style={{marginBottom:20}}>
          <div className="card-header"><span style={{fontWeight:700}}>📋 {ar?'سجل طلبات السحب':'Withdrawal History'} ({(withdrawals||[]).length})</span></div>
          <div className="table-wrapper">
            <table className="table">
              <thead><tr>
                <th>{ar?'المبلغ':'Amount'}</th><th>{ar?'الطريقة':'Method'}</th><th>{ar?'الحساب':'Account'}</th>
                <th>{ar?'تاريخ الطلب':'Requested'}</th><th>{ar?'الحالة':'Status'}</th><th>{ar?'ملاحظة الأدمن':'Admin Note'}</th>
              </tr></thead>
              <tbody>
                {(withdrawals||[]).map(wd=>(
                  <tr key={wd.id}>
                    <td style={{fontWeight:800,color:'var(--primary)',fontSize:15}}>${wd.amount.toFixed(2)}</td>
                    <td style={{fontSize:13}}>{payMethodLabels[wd.method]||wd.method}</td>
                    <td style={{fontSize:12,color:'var(--text-muted)',maxWidth:140}}>{wd.accountDetails}</td>
                    <td style={{fontSize:11}}>{new Date(wd.requestedAt).toLocaleDateString(ar?'ar-IQ':'en-US')}</td>
                    <td><span className={`badge ${statusBadge[wd.status]||'badge-info'}`}>{statusLabel[wd.status]||wd.status}</span></td>
                    <td style={{fontSize:11,color:wd.status==='rejected'?'var(--danger)':wd.status==='paid'?'var(--success)':'var(--text-muted)'}}>{wd.note||'–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Transaction Log */}
      {wallet.transactions?.length > 0 && (
        <div className="card">
          <div className="card-header"><span style={{fontWeight:700}}>📊 {ar?'سجل المعاملات المالية':'Transaction Log'}</span></div>
          <div className="table-wrapper">
            <table className="table">
              <thead><tr><th>{ar?'النوع':'Type'}</th><th>{ar?'المبلغ':'Amount'}</th><th>{ar?'الوصف':'Description'}</th><th>{ar?'التاريخ':'Date'}</th></tr></thead>
              <tbody>
                {[...wallet.transactions].reverse().map(tx=>(
                  <tr key={tx.id}>
                    <td><span className={`badge ${tx.type==='credit'?'badge-success':'badge-danger'}`}>{tx.type==='credit'?(ar?'إيداع':'Credit'):(ar?'خصم':'Debit')}</span></td>
                    <td style={{fontWeight:700,color:tx.type==='credit'?'var(--success)':'var(--danger)',fontSize:15}}>{tx.type==='credit'?'+':'-'}${tx.amount.toFixed(2)}</td>
                    <td style={{fontSize:13}}>{tx.description}</td>
                    <td style={{fontSize:11}}>{new Date(tx.date).toLocaleDateString(ar?'ar-IQ':'en-US')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
