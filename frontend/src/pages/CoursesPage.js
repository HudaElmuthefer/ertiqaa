import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';
import { CourseCard, Spinner, EmptyState } from '../components/index';
import { coursesAPI, categoriesAPI, enrollmentsAPI, instructorsAPI } from '../api';

export default function CoursesPage() {
  const { lang, user, addToast } = useApp();
  const t = useT(lang);
  const nav = useNavigate();
  const ar = lang === 'ar';
  const [searchParams, setSearchParams] = useSearchParams();

  const [courses,  setCourses]  = useState([]);
  const [cats,     setCats]     = useState([]);
  const [instrs,   setInstrs]   = useState([]);
  const [total,    setTotal]    = useState(0);
  const [page,     setPage]     = useState(1);
  const [loading,  setLoading]  = useState(true);
  const [browseBy, setBrowseBy] = useState('category'); // 'category' | 'instructor'
  const [selectedInst, setSelectedInst] = useState(null);
  const [instCourses, setInstCourses]   = useState([]);
  const [instLoading, setInstLoading]   = useState(false);

  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    level: '',
    search: '',
    sort: 'popular',
    free: '',
    instructorId: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { ...filters, page, limit: 9 };
      const res = await coursesAPI.getAll(params);
      setCourses(res.data.courses);
      setTotal(res.data.total);
    } catch { addToast(t('error'), 'error'); }
    finally { setLoading(false); }
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    categoriesAPI.getAll().then(r => setCats(r.data.categories));
    instructorsAPI.getAll().then(r => setInstrs(r.data.instructors));
  }, []);

  const setF = (key, val) => { setFilters(f => ({ ...f, [key]: val })); setPage(1); };

  const selectInstructor = async (inst) => {
    setSelectedInst(inst);
    setInstLoading(true);
    try {
      // fetch courses by this instructor
      const res = await coursesAPI.getAll({ instructorId: inst.id, limit: 50 });
      setInstCourses(res.data.courses);
    } catch { setInstCourses([]); }
    finally { setInstLoading(false); }
  };

  const handleEnroll = async (course) => {
    if (!user) { addToast(ar ? 'سجّل دخولك أولاً' : 'Login first', 'info'); nav('/login'); return; }
    if (['instructor','super_admin','admin'].includes(user.role)) {
      addToast(ar ? 'أنت مدرب — راجع لوحتك لإدارة دوراتك' : 'You are an instructor — use your panel', 'info');
      nav('/instructor'); return;
    }
    try {
      if (course.isFree) {
        await enrollmentsAPI.enroll(course.id);
        addToast(ar ? 'تم التسجيل! 🎉' : 'Enrolled! 🎉');
        nav('/dashboard');
      } else {
        nav(`/pay/${course.id}`);
      }
    } catch (err) { addToast(err.response?.data?.error || t('error'), 'error'); }
  };

  const sorts = [
    ['popular', ar ? 'الأكثر شعبية' : 'Most Popular'],
    ['rating',  ar ? 'الأعلى تقييماً' : 'Highest Rated'],
    ['newest',  ar ? 'الأحدث' : 'Newest'],
    ['price_asc',  ar ? 'السعر: الأقل' : 'Price: Low'],
    ['price_desc', ar ? 'السعر: الأعلى' : 'Price: High'],
  ];
  const levels = [
    ['', ar ? 'الكل' : 'All'],
    ['beginner',     ar ? 'مبتدئ' : 'Beginner'],
    ['intermediate', ar ? 'متوسط' : 'Intermediate'],
    ['advanced',     ar ? 'متقدم' : 'Advanced'],
  ];

  return (
    <div style={{ maxWidth: 1380, margin: '0 auto', padding: 24 }}>
      <div className="page-header">
        <div className="page-title">
          <div className="icon">📚</div>
          {ar ? 'كل الدورات' : 'All Courses'}
          <span className="badge badge-info">{total}</span>
        </div>
        {/* Browse by toggle */}
        <div style={{ display: 'flex', border: '1.5px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
          {[['category', ar ? '⊞ حسب المجال' : '⊞ By Category'], ['instructor', ar ? '👤 حسب المدرب' : '👤 By Instructor']].map(([key, label]) => (
            <button key={key} onClick={() => { setBrowseBy(key); setSelectedInst(null); }}
              style={{ padding: '8px 14px', background: browseBy === key ? 'var(--primary)' : 'var(--bg-secondary)', color: browseBy === key ? '#000' : 'var(--text-muted)', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600 }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* BROWSE BY INSTRUCTOR */}
      {browseBy === 'instructor' ? (
        <div>
          {!selectedInst ? (
            <>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 20 }}>
                {ar ? 'اختر مدرباً لعرض دوراته:' : 'Select an instructor to view their courses:'}
              </p>
              <div className="instructors-grid">
                {(instrs||[]).map(inst => (
                  <div key={inst.id} className="instructor-card" onClick={() => selectInstructor(inst)} style={{ cursor: 'pointer' }}>
                    <div className="instructor-card-top" style={{ background: `linear-gradient(135deg,${inst.color}22,${inst.color}11)` }}>
                      <div className="avatar" style={{ background: inst.color || '#3B82F6', width: 72, height: 72, fontSize: 28, margin: '0 auto 12px', border: `3px solid ${inst.color}40` }}>
                        {inst.avatar || inst.name?.charAt(0)}
                      </div>
                      <h3>{ar ? inst.name : (inst.nameEn || inst.name)}</h3>
                      <p className="spec">{ar ? inst.specialization : (inst.specializationEn || inst.specialization)}</p>
                      <span className="title-badge">{ar ? (inst.title || 'مدرب معتمد') : (inst.titleEn || 'Certified')}</span>
                    </div>
                    <div className="instructor-card-stats">
                      <div className="ic-stat"><strong style={{ color: '#f59e0b' }}>⭐ {inst.rating?.toFixed(1) || '5.0'}</strong><span>{ar ? 'التقييم' : 'Rating'}</span></div>
                      <div className="ic-stat"><strong>{(inst.totalStudents || 0).toLocaleString()}</strong><span>{ar ? 'الطلاب' : 'Students'}</span></div>
                      <div className="ic-stat"><strong>{inst.coursesCount || 0}</strong><span>{ar ? 'دورة' : 'Courses'}</span></div>
                    </div>
                    <div className="instructor-card-body">
                      <button className="btn btn-primary btn-sm" style={{ width: '100%', justifyContent: 'center' }}>
                        {ar ? 'عرض الدورات ←' : 'View Courses →'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              {/* Instructor courses view */}
              <div style={{ marginBottom: 20 }}>
                <button className="btn btn-outline btn-sm" onClick={() => setSelectedInst(null)} style={{ marginBottom: 16 }}>
                  ← {ar ? 'رجوع للمدربين' : 'Back to Instructors'}
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16, background: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border)' }}>
                  <div className="avatar" style={{ background: selectedInst.color || '#3B82F6', width: 56, height: 56, fontSize: 22, flexShrink: 0 }}>
                    {selectedInst.avatar || selectedInst.name?.charAt(0)}
                  </div>
                  <div>
                    <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 3 }}>{ar ? selectedInst.name : (selectedInst.nameEn || selectedInst.name)}</h3>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{ar ? selectedInst.specialization : (selectedInst.specializationEn || selectedInst.specialization)}</p>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{ar ? selectedInst.bio : (selectedInst.bioEn || selectedInst.bio)}</p>
                  </div>
                  <button className="btn btn-outline btn-sm" style={{ flexShrink: 0, marginInlineStart: 'auto' }}
                    onClick={() => nav(`/messages/${selectedInst.id}`)}>
                    💬 {ar ? 'تواصل مع المدرب' : 'Message Instructor'}
                  </button>
                </div>
              </div>
              {instLoading ? <Spinner /> : instCourses.length === 0 ? (
                <EmptyState icon="📚" title={ar ? 'لا توجد دورات منشورة لهذا المدرب' : 'No published courses for this instructor'} />
              ) : (
                <div className="courses-grid">
                  {(instCourses||[]).map(c => (
                    <div key={c.id} onClick={() => nav(`/courses/${c.id}`)}>
                      <CourseCard course={c} lang={lang} onEnroll={handleEnroll} />
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        /* BROWSE BY CATEGORY */
        <div style={{ display: 'flex', gap: 24 }}>
          {/* Sidebar */}
          <div style={{ width: 230, flexShrink: 0 }}>
            <div className="card" style={{ position: 'sticky', top: 80 }}>
              <div className="card-header"><span style={{ fontSize: 14, fontWeight: 700 }}>🔍 {ar ? 'تصفية' : 'Filter'}</span></div>
              <div className="card-body" style={{ padding: 14 }}>
                <input className="form-control" placeholder={ar ? 'ابحث...' : 'Search...'} value={filters.search}
                  onChange={e => setF('search', e.target.value)} style={{ marginBottom: 14 }} />
                <div style={{ marginBottom: 14 }}>
                  <div className="form-label">{ar ? 'التخصص' : 'Category'}</div>
                  {[['', ar ? 'الكل' : 'All'], ...(cats||[]).map(c => [c.id, ar ? c.name : (c.nameEn || c.name)])].map(([val, label]) => (
                    <label key={val} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 7, cursor: 'pointer' }}>
                      <input type="radio" name="cat" checked={filters.category === val} onChange={() => setF('category', val)} />
                      {label}
                    </label>
                  ))}
                </div>
                <div style={{ marginBottom: 14 }}>
                  <div className="form-label">{ar ? 'المستوى' : 'Level'}</div>
                  {(levels||[]).map(([val, label]) => (
                    <label key={val} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 7, cursor: 'pointer' }}>
                      <input type="radio" name="level" checked={filters.level === val} onChange={() => setF('level', val)} />
                      {label}
                    </label>
                  ))}
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', marginBottom: 14 }}>
                  <input type="checkbox" checked={filters.free === 'true'} onChange={e => setF('free', e.target.checked ? 'true' : '')} />
                  {ar ? 'مجاني فقط' : 'Free Only'}
                </label>
                <button className="btn btn-outline btn-sm" style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => { setFilters({ category:'', level:'', search:'', sort:'popular', free:'', instructorId:'' }); setPage(1); }}>
                  {ar ? 'إعادة الضبط' : 'Reset'}
                </button>
              </div>
            </div>
          </div>

          {/* Results */}
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {ar ? `${(courses||[]).length} من ${total} نتيجة` : `${(courses||[]).length} of ${total} results`}
              </span>
              <select className="form-control" style={{ width: 'auto', fontSize: 13 }} value={filters.sort} onChange={e => setF('sort', e.target.value)}>
                {(sorts||[]).map(([val, label]) => <option key={val} value={val}>{label}</option>)}
              </select>
            </div>

            {loading ? <Spinner /> : (courses||[]).length === 0 ? (
              <EmptyState icon="🔍" title={ar ? 'لا توجد نتائج' : 'No results'} sub={ar ? 'جرّب تغيير معايير البحث' : 'Try different filters'} />
            ) : (
              <>
                <div className="courses-grid">
                  {(courses||[]).map(c => (
                    <div key={c.id} onClick={() => nav(`/courses/${c.id}`)}>
                      <CourseCard course={c} lang={lang} onEnroll={handleEnroll} />
                    </div>
                  ))}
                </div>
                {/* Pagination */}
                {total > 9 && (
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 24, flexWrap: 'wrap' }}>
                    {page > 1 && (
                      <button className="btn btn-outline btn-sm" onClick={() => setPage(p => p - 1)}>
                        {ar ? '← السابق' : '← Prev'}
                      </button>
                    )}
                    {Array.from({ length: Math.min(Math.ceil((total||0) / 9), 8) }, (_, i) => i + 1).map(p => (
                      <button key={p} onClick={() => setPage(p)}
                        style={{ padding: '7px 13px', borderRadius: 8, border: '1.5px solid', borderColor: p === page ? 'var(--primary)' : 'var(--border)', background: p === page ? 'var(--primary)' : 'transparent', color: p === page ? '#000' : 'var(--text-secondary)', cursor: 'pointer', fontWeight: p === page ? 700 : 400 }}>
                        {p}
                      </button>
                    ))}
                    {page < Math.ceil((total||0) / 9) && (
                      <button className="btn btn-outline btn-sm" onClick={() => setPage(p => p + 1)}>
                        {ar ? 'التالي →' : 'Next →'}
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
