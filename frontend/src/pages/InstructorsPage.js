import { useState, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';
import { Spinner, EmptyState } from '../components/index';
import { useNavigate } from 'react-router-dom';
import { instructorsAPI } from '../api';

export default function InstructorsPage() {
  const { lang, addToast } = useApp();
  const t = useT(lang);
  const ar = lang === 'ar';
  const [instructors, setInstructors] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState('');
  const [view,        setView]        = useState('cards');
  const [selected,    setSelected]    = useState(null);
  const [modal,       setModal]       = useState(false);
  const [filter,      setFilter]      = useState('all');
  const nav = useNavigate();

  useEffect(() => {
    instructorsAPI.getAll()
      .then(r => setInstructors(r.data.instructors))
      .catch(() => addToast(t('error'), 'error'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = (instructors||[]).filter(i => {
    const q = search.toLowerCase();
    const matchQ = (i.name || '').toLowerCase().includes(q) ||
      (i.nameEn || '').toLowerCase().includes(q) ||
      (i.specialization || '').toLowerCase().includes(q) ||
      (i.specializationEn || '').toLowerCase().includes(q);
    return matchQ;
  });

  const openView = (inst) => { setSelected(inst); setModal(true); };

  if (loading) return <div style={{ padding: 40 }}><Spinner /></div>;

  return (
    <div className="fade-in" style={{ padding: 28 }}>
      <div className="page-header">
        <div className="page-title">
          <div className="icon">🎓</div>
          {t('instructorsTitle')}
          <span className="badge badge-info" style={{ fontSize: 13 }}>{(instructors||[]).length}</span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ display: 'flex', border: '1.5px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
            {['cards', 'table'].map(v => (
              <button key={v} onClick={() => setView(v)}
                style={{ padding: '8px 14px', background: view === v ? 'var(--primary)' : 'var(--bg-secondary)', color: view === v ? '#000' : 'var(--text-muted)', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600 }}>
                {v === 'cards' ? '⊞' : '☰'} {v === 'cards' ? (ar ? 'بطاقات' : 'Cards') : (ar ? 'جدول' : 'Table')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ padding: '14px 20px' }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="search-input-wrapper" style={{ flex: 1, minWidth: 220 }}>
              <span className="search-icon">🔍</span>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder={ar ? 'ابحث عن مدرب أو تخصص...' : 'Search instructor or specialization...'} />
            </div>
          </div>
        </div>
      </div>

      {/* Cards View */}
      {view === 'cards' ? (
        (filtered||[]).length === 0 ? (
          <EmptyState icon="🎓" title={ar ? 'لا يوجد مدربون' : 'No instructors found'} />
        ) : (
          <div className="instructors-grid">
            {(filtered||[]).map(inst => (
              <div key={inst.id} className="instructor-card">
                {/* Top - like doctor card */}
                <div className="instructor-card-top"
                  style={{ background: `linear-gradient(135deg,${inst.color}22,${inst.color}11)` }}>
                  <div className="avatar"
                    style={{ background: inst.color || '#3B82F6', width: 72, height: 72, fontSize: 28, margin: '0 auto 12px', border: `3px solid ${inst.color}40` }}>
                    {inst.avatar || inst.name?.charAt(0)}
                  </div>
                  <h3>{ar ? inst.name : (inst.nameEn || inst.name)}</h3>
                  <p className="spec">{ar ? inst.specialization : (inst.specializationEn || inst.specialization)}</p>
                  <span className="title-badge">
                    {ar ? (inst.title || 'مدرب معتمد') : (inst.titleEn || 'Certified Instructor')}
                  </span>
                </div>

                {/* Stats row - like doctor stats */}
                <div className="instructor-card-stats">
                  <div className="ic-stat">
                    <strong style={{ color: '#f59e0b' }}>⭐ {inst.rating?.toFixed(1) || '5.0'}</strong>
                    <span>{t('rating')}</span>
                  </div>
                  <div className="ic-stat">
                    <strong>{(inst.totalStudents || 0).toLocaleString()}</strong>
                    <span>{t('students')}</span>
                  </div>
                  <div className="ic-stat">
                    <strong>{inst.experience || '5'}+</strong>
                    <span>{ar ? 'سنة' : 'Yrs'}</span>
                  </div>
                </div>

                {/* Body */}
                <div className="instructor-card-body">
                  <div className="instructor-card-info">
                    {inst.workHours && (
                      <span>⏰ {inst.workHours}</span>
                    )}
                    {inst.availableDays?.length > 0 && (
                      <span>📅 {inst.availableDays.slice(0, 3).join(' · ')}{inst.availableDays.length > 3 ? '...' : ''}</span>
                    )}
                    <span>🎓 {inst.coursesCount || 0} {ar ? 'دورة' : 'courses'}</span>
                  </div>
                  <div className="instructor-card-actions">
                    <button className="btn btn-primary btn-sm" style={{ flex: 1 }}
                      onClick={() => openView(inst)}>
                      {t('viewProfile')}
                    </button>
                    <button className="btn btn-outline btn-sm" style={{ flex: 1 }}
                      onClick={e => { e.stopPropagation(); nav(`/messages/${inst.id}`); }}>
                      💬 {t('contactInstructor')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Table View */
        <div className="card">
          <div className="table-wrapper">
            <table className={`table ${!ar ? 'en' : ''}`}>
              <thead>
                <tr>
                  <th>{ar ? 'المدرب' : 'Instructor'}</th>
                  <th>{ar ? 'التخصص' : 'Specialization'}</th>
                  <th>{ar ? 'الخبرة' : 'Experience'}</th>
                  <th>{ar ? 'التقييم' : 'Rating'}</th>
                  <th>{ar ? 'الطلاب' : 'Students'}</th>
                  <th>{ar ? 'الدورات' : 'Courses'}</th>
                  <th>{ar ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody>
                {(filtered||[]).map(inst => (
                  <tr key={inst.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar" style={{ background: inst.color || '#3B82F6', width: 36, height: 36, fontSize: 14 }}>
                          {inst.avatar || inst.name?.charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{ar ? inst.name : (inst.nameEn || inst.name)}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ar ? inst.title : (inst.titleEn || inst.title)}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontSize: 13 }}>{ar ? inst.specialization : (inst.specializationEn || inst.specialization)}</td>
                    <td>{inst.experience}+ {ar ? 'سنوات' : 'yrs'}</td>
                    <td><span style={{ color: '#f59e0b' }}>★ {inst.rating?.toFixed(1)}</span></td>
                    <td>{(inst.totalStudents || 0).toLocaleString()}</td>
                    <td>{inst.coursesCount || 0}</td>
                    <td>
                      <button className="btn btn-primary btn-sm" onClick={() => openView(inst)}>
                        {t('viewProfile')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View Profile Modal */}
      {modal && selected && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{ar ? 'ملف المدرب' : 'Instructor Profile'}</h3>
              <button className="modal-close" onClick={() => setModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {/* Header */}
              <div style={{ textAlign: 'center', padding: '20px 0 24px', borderBottom: '1px solid var(--border)', marginBottom: 20 }}>
                <div className="avatar"
                  style={{ background: selected.color, width: 80, height: 80, fontSize: 32, margin: '0 auto 12px' }}>
                  {selected.avatar || selected.name?.charAt(0)}
                </div>
                <h3 style={{ fontSize: 18, marginBottom: 4 }}>{ar ? selected.name : (selected.nameEn || selected.name)}</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 8 }}>
                  {ar ? selected.specialization : (selected.specializationEn || selected.specialization)}
                </p>
                <span className="badge badge-primary">{ar ? (selected.title || 'مدرب معتمد') : (selected.titleEn || 'Certified Instructor')}</span>
              </div>
              {/* Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 20 }}>
                {[
                  ['⭐', selected.rating?.toFixed(1) || '5.0', ar ? 'التقييم' : 'Rating'],
                  ['👥', (selected.totalStudents || 0).toLocaleString(), ar ? 'الطلاب' : 'Students'],
                  ['📅', `${selected.experience || 5}+`, ar ? 'سنوات خبرة' : 'Yrs Exp'],
                ].map(([icon, val, label]) => (
                  <div key={label} style={{ textAlign: 'center', background: 'var(--bg-primary)', borderRadius: 10, padding: 14 }}>
                    <div style={{ fontSize: 20, marginBottom: 4 }}>{icon}</div>
                    <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 2 }}>{val}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</div>
                  </div>
                ))}
              </div>
              {/* Info */}
              {selected.bio && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6, color: 'var(--text-secondary)' }}>
                    {ar ? 'نبذة عن المدرب' : 'About'}
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.7 }}>
                    {ar ? selected.bio : (selected.bioEn || selected.bio)}
                  </p>
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 13 }}>
                {selected.workHours && (
                  <div style={{ background: 'var(--bg-primary)', borderRadius: 8, padding: 12 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>⏰ {t('workHours')}</div>
                    <div style={{ color: 'var(--text-muted)' }}>{selected.workHours}</div>
                  </div>
                )}
                {selected.availableDays?.length > 0 && (
                  <div style={{ background: 'var(--bg-primary)', borderRadius: 8, padding: 12 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>📅 {t('availableDays')}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{selected.availableDays.join(' · ')}</div>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(false)}>{ar ? 'إغلاق' : 'Close'}</button>
              <button className="btn btn-primary" onClick={() => { setModal(false); nav(`/messages/${selected.id}`); }}>
                💬 {t('contactInstructor')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
