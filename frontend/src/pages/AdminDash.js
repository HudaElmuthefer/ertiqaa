import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';
import { Spinner, StatCard } from '../components/index';
import { analyticsAPI, usersAPI, coursesAPI, financeAPI, withdrawalsAPI, blogAPI, blogManageAPI, exportAPI } from '../api';
import { authAPI } from '../api';

export default function AdminDash() {
  const { user, lang, addToast } = useApp();
  const t = useT(lang);
  const nav = useNavigate();
  const ar = lang === 'ar';
  const [tab, setTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [addModal, setAddModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'student' });

  const loadUsers = async (s = '', r = '') => {
    const res = await usersAPI.getAll({ search: s, role: r });
    setUsers(res.data.users);
  };

  useEffect(() => {
    if (!user) { nav('/login'); return; }
    if (!['super_admin', 'admin'].includes(user.role)) { nav('/'); return; }
    Promise.all([analyticsAPI.admin(), usersAPI.getAll(), coursesAPI.getAll({ limit: 50 })])
      .then(([a, u, c]) => { setAnalytics(a.data.analytics); setUsers(u.data.users); setCourses(c.data.courses); })
      .finally(() => setLoading(false));
  }, [user]);

  const toggleStatus = async (uid, current) => {
    try {
      if (current) await usersAPI.delete(uid);
      else await usersAPI.update(uid, { isActive: true });
      addToast(ar ? (current ? 'تم تعطيل الحساب' : 'تم تفعيل الحساب') : (current ? 'Disabled' : 'Enabled'));
      loadUsers(userSearch, roleFilter);
    } catch (err) { addToast(err.response?.data?.error || t('error'), 'error'); }
  };

  const handleAddUser = async () => {
    try {
      const res = await fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newUser) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      addToast(ar ? 'تم إضافة المستخدم' : 'User added');
      setAddModal(false);
      setNewUser({ name: '', email: '', password: '', role: 'student' });
      loadUsers(userSearch, roleFilter);
    } catch (err) { addToast(err.message || t('error'), 'error'); }
  };

  const handleEditUser = async () => {
    try {
      await usersAPI.update(editUser.id, { name: editUser.name, role: editUser.role });
      addToast(ar ? 'تم التحديث' : 'Updated');
      setEditUser(null);
      loadUsers(userSearch, roleFilter);
    } catch (err) { addToast(t('error'), 'error'); }
  };

  if (loading) return <Spinner />;

  const roleLabel = r => ({ super_admin: 'Super Admin', admin: 'Admin', instructor: ar ? 'مدرب' : 'Instructor', student: ar ? 'طالب' : 'Student' }[r] || r);
  const roleBadge = r => ({ super_admin: 'badge-danger', admin: 'badge-warning', instructor: 'badge-info', student: 'badge-primary' }[r] || 'badge-primary');

  // Admin sidebar — management only, no student features
  const sidebar = [
    ['overview',   '🏠', ar ? 'نظرة عامة' : 'Overview'],
    ['users',      '👥', ar ? 'المستخدمون' : 'Users'],
    ['courses',    '🎓', ar ? 'الدورات' : 'Courses'],
    ['analytics',  '📊', ar ? 'التحليلات' : 'Analytics'],
    ['categories', '🗂️', ar ? 'التخصصات' : 'Categories'],
  ];

  return (
    <div className="dash-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">⚡</div>
          <span className="sidebar-logo-text">{ar ? 'الإدارة' : 'Admin'}</span>
        </div>
        <div className="sidebar-user">
          <div className="avatar" style={{ background: user?.color || '#F5C842', width: 38, height: 38 }}>{user?.avatar || user?.name?.charAt(0)}</div>
          <div>
            <div className="sidebar-user-name">{user?.name}</div>
            <div className="sidebar-user-role" style={{ color: 'var(--danger)', fontSize: 11 }}>⚡ Super Admin</div>
          </div>
        </div>
        <div className="sidebar-section">{ar ? 'الإدارة' : 'Admin'}</div>
        {(sidebar||[]).map(([key, icon, label]) => (
          <div key={key} className={`sidebar-item ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>
            <span className="s-icon">{icon}</span><span>{label}</span>
          </div>
        ))}
      </aside>

      <main className="dash-content">
        <div className="page-header">
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>{ar ? <><span style={{ color: 'var(--primary)' }}>لوحة</span> الإدارة</> : <><span style={{ color: 'var(--primary)' }}>Admin</span> Dashboard</>}</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{display:'flex',gap:6}}>
            <button className="btn btn-outline btn-sm" onClick={()=>{exportAPI.download('payments','csv');addToast(ar?'جاري تحميل المدفوعات...':'Downloading payments...','info');}}>📥 {ar?'مدفوعات CSV':'Payments CSV'}</button>
            <button className="btn btn-outline btn-sm" onClick={()=>{exportAPI.download('users','csv');addToast(ar?'جاري تحميل المستخدمين...':'Downloading users...','info');}}>📥 {ar?'مستخدمون CSV':'Users CSV'}</button>
          </div>
          </div>
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="fade-in">
            <div className="stats-grid">
              <StatCard icon="👥" value={(analytics?.totalStudents || 0).toLocaleString()} label={ar ? 'إجمالي الطلاب' : 'Total Students'} bg="rgba(59,130,246,.1)" color="var(--info)" />
              <StatCard icon="🎓" value={(analytics?.totalInstructors || 0).toLocaleString()} label={ar ? 'المدربون' : 'Instructors'} bg="rgba(20,184,166,.1)" color="var(--accent)" />
              <StatCard icon="📚" value={(analytics?.totalCourses || 0).toLocaleString()} label={ar ? 'الدورات المنشورة' : 'Published Courses'} bg="rgba(245,200,66,.1)" color="var(--primary)" />
              <StatCard icon="⭐" value={(analytics?.averageRating || 0).toFixed(2)} label={ar ? 'تقييم المنصة' : 'Platform Rating'} bg="rgba(139,92,246,.1)" color="var(--purple)" />
            </div>
            <div className="card">
              <div className="card-header"><span style={{ fontWeight: 700 }}>{ar ? 'أفضل الدورات' : 'Top Courses'}</span></div>
              <div className="table-wrapper">
                <table className={`table ${!ar ? 'en' : ''}`}>
                  <thead><tr><th>#</th><th>{ar ? 'الدورة' : 'Course'}</th><th>{ar ? 'الطلاب' : 'Students'}</th><th>{ar ? 'التقييم' : 'Rating'}</th></tr></thead>
                  <tbody>
                    {(analytics?.topCourses || []).map((c, i) => (
                      <tr key={c.id}>
                        <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{i + 1}</td>
                        <td style={{ fontWeight: 600 }}>{c.title}</td>
                        <td>{c.studentsCount?.toLocaleString()}</td>
                        <td><span style={{ color: '#f59e0b' }}>★ {c.rating}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* USERS */}
        {tab === 'users' && (
          <div className="fade-in">
            <div className="page-header">
              <h3 className="page-title"><span className="icon">👥</span>{ar ? `إدارة المستخدمين (${(users||[]).length})` : `Manage Users (${(users||[]).length})`}</h3>
              <button className="btn btn-primary btn-sm" onClick={() => setAddModal(true)}>+ {t('addUser')}</button>
            </div>
            <div className="card" style={{ marginBottom: 16 }}>
              <div className="card-body" style={{ padding: '14px 20px', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <div className="search-input-wrapper" style={{ flex: 1, minWidth: 200 }}>
                  <span className="search-icon">🔍</span>
                  <input value={userSearch} onChange={e => { setUserSearch(e.target.value); loadUsers(e.target.value, roleFilter); }}
                    placeholder={ar ? 'بحث بالاسم أو الإيميل...' : 'Search by name or email...'} />
                </div>
                <select className="form-control" style={{ width: 160 }} value={roleFilter}
                  onChange={e => { setRoleFilter(e.target.value); loadUsers(userSearch, e.target.value); }}>
                  <option value="">{ar ? 'كل الأدوار' : 'All Roles'}</option>
                  <option value="student">{ar ? 'طالب' : 'Student'}</option>
                  <option value="instructor">{ar ? 'مدرب' : 'Instructor'}</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div className="card table-wrapper">
              <table className={`table ${!ar ? 'en' : ''}`}>
                <thead><tr>
                  <th>{ar ? 'المستخدم' : 'User'}</th>
                  <th>{ar ? 'الدور' : 'Role'}</th>
                  <th>{ar ? 'النقاط' : 'Points'}</th>
                  <th>{ar ? 'تاريخ الانضمام' : 'Joined'}</th>
                  <th>{ar ? 'الحالة' : 'Status'}</th>
                  <th>{ar ? 'إجراءات' : 'Actions'}</th>
                </tr></thead>
                <tbody>
                  {(users||[]).map(u => (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="avatar" style={{ background: u.color || '#3B82F6', width: 34, height: 34, fontSize: 13 }}>{u.avatar || u.name?.charAt(0)}</div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13 }}>{u.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td><span className={`badge ${roleBadge(u.role)}`}>{roleLabel(u.role)}</span></td>
                      <td style={{ color: 'var(--primary)', fontWeight: 700 }}>{(u.points || 0).toLocaleString()}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(u.createdAt).toLocaleDateString(ar ? 'ar-IQ' : 'en-US')}</td>
                      <td><span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>{u.isActive ? (ar ? 'نشط' : 'Active') : (ar ? 'معطّل' : 'Disabled')}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-outline btn-sm" onClick={() => setEditUser({ ...u })}>✏️</button>
                          <button className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-success'}`} onClick={() => toggleStatus(u.id, u.isActive)}>
                            {u.isActive ? (ar ? 'تعطيل' : 'Disable') : (ar ? 'تفعيل' : 'Enable')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Add User Modal */}
            {addModal && (
              <div className="modal-overlay" onClick={() => setAddModal(false)}>
                <div className="modal" onClick={e => e.stopPropagation()}>
                  <div className="modal-header">
                    <h3>{ar ? 'إضافة مستخدم جديد' : 'Add New User'}</h3>
                    <button className="modal-close" onClick={() => setAddModal(false)}>×</button>
                  </div>
                  <div className="modal-body">
                    {[['name', ar ? 'الاسم الكامل' : 'Full Name', 'text'], ['email', ar ? 'البريد الإلكتروني' : 'Email', 'email'], ['password', ar ? 'كلمة المرور' : 'Password', 'password']].map(([key, label, type]) => (
                      <div key={key} className="form-group">
                        <label className="form-label">{label}</label>
                        <input className="form-control" type={type} value={newUser[key]} onChange={e => setNewUser(u => ({ ...u, [key]: e.target.value }))} />
                      </div>
                    ))}
                    <div className="form-group">
                      <label className="form-label">{ar ? 'الدور' : 'Role'}</label>
                      <select className="form-control" value={newUser.role} onChange={e => setNewUser(u => ({ ...u, role: e.target.value }))}>
                        <option value="student">{ar ? 'طالب' : 'Student'}</option>
                        <option value="instructor">{ar ? 'مدرب' : 'Instructor'}</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button className="btn btn-outline" onClick={() => setAddModal(false)}>{ar ? 'إلغاء' : 'Cancel'}</button>
                    <button className="btn btn-primary" onClick={handleAddUser}>{ar ? 'إضافة' : 'Add'}</button>
                  </div>
                </div>
              </div>
            )}

            {/* Edit User Modal */}
            {editUser && (
              <div className="modal-overlay" onClick={() => setEditUser(null)}>
                <div className="modal" onClick={e => e.stopPropagation()}>
                  <div className="modal-header">
                    <h3>{ar ? 'تعديل المستخدم' : 'Edit User'}</h3>
                    <button className="modal-close" onClick={() => setEditUser(null)}>×</button>
                  </div>
                  <div className="modal-body">
                    <div className="form-group">
                      <label className="form-label">{ar ? 'الاسم' : 'Name'}</label>
                      <input className="form-control" value={editUser.name} onChange={e => setEditUser(u => ({ ...u, name: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">{ar ? 'الدور' : 'Role'}</label>
                      <select className="form-control" value={editUser.role} onChange={e => setEditUser(u => ({ ...u, role: e.target.value }))}>
                        <option value="student">{ar ? 'طالب' : 'Student'}</option>
                        <option value="instructor">{ar ? 'مدرب' : 'Instructor'}</option>
                        <option value="admin">Admin</option>
                        <option value="super_admin">Super Admin</option>
                      </select>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button className="btn btn-outline" onClick={() => setEditUser(null)}>{ar ? 'إلغاء' : 'Cancel'}</button>
                    <button className="btn btn-primary" onClick={handleEditUser}>{ar ? 'حفظ' : 'Save'}</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* COURSES */}
        {tab === 'courses' && (
          <div className="fade-in">
            <h3 className="page-title" style={{ marginBottom: 20 }}><span className="icon">🎓</span>{ar ? `إدارة الدورات (${(courses||[]).length})` : `Manage Courses (${(courses||[]).length})`}</h3>
            <div className="card table-wrapper">
              <table className={`table ${!ar ? 'en' : ''}`}>
                <thead><tr>
                  <th>{ar ? 'الدورة' : 'Course'}</th>
                  <th>{ar ? 'الطلاب' : 'Students'}</th>
                  <th>{ar ? 'التقييم' : 'Rating'}</th>
                  <th>{ar ? 'الحالة' : 'Status'}</th>
                  <th>{ar ? 'إجراء' : 'Action'}</th>
                </tr></thead>
                <tbody>
                  {(courses||[]).map(c => (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ fontSize: '1.3rem' }}>{c.thumbnail}</span>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>{ar ? c.title : (c.titleEn || c.title)}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.lecturesCount} {ar ? 'محاضرة' : 'lectures'}</div>
                          </div>
                        </div>
                      </td>
                      <td>{c.studentsCount?.toLocaleString()}</td>
                      <td><span style={{ color: '#f59e0b' }}>★ {c.rating?.toFixed(1) || '–'}</span></td>
                      <td><span className={`badge ${c.isPublished ? 'badge-success' : 'badge-warning'}`}>{c.isPublished ? (ar ? 'منشور' : 'Published') : (ar ? 'مسودة' : 'Draft')}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-outline btn-sm" onClick={() => nav(`/courses/${c.id}`)}>👁</button>
                          <button className="btn btn-danger btn-sm" onClick={async () => {
                            if (!window.confirm(ar ? 'حذف الدورة؟' : 'Delete course?')) return;
                            await coursesAPI.delete(c.id);
                            addToast(ar ? 'تم الحذف' : 'Deleted');
                            const res = await coursesAPI.getAll({ limit: 50 });
                            setCourses(res.data.courses);
                          }}>🗑</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ANALYTICS */}
        {tab === 'analytics' && (
          <div className="fade-in">
            <h3 className="page-title" style={{ marginBottom: 20 }}><span className="icon">📊</span>{ar ? 'تحليلات المنصة' : 'Platform Analytics'}</h3>
            <div className="grid-2">
              {[
                [ar ? 'إجمالي الطلاب' : 'Total Students', analytics?.totalStudents?.toLocaleString(), 'var(--info)'],
                [ar ? 'المدربون' : 'Instructors', analytics?.totalInstructors, 'var(--accent)'],
                [ar ? 'الدورات المنشورة' : 'Published Courses', analytics?.totalCourses, 'var(--primary)'],
                [ar ? 'إجمالي التسجيلات' : 'Total Enrollments', analytics?.totalEnrollments?.toLocaleString(), 'var(--purple)'],
                [ar ? 'تقييم المنصة' : 'Platform Rating', analytics?.averageRating?.toFixed(2) + ' ★', 'var(--warning)'],
              ].map(([label, val, color]) => (
                <div key={label} className="card">
                  <div className="card-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{label}</span>
                    <span style={{ fontSize: 20, fontWeight: 900, color }}>{val}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BLOG */}
        {tab === 'blog' && (
          <BlogManagementTab ar={ar} addToast={addToast} />
        )}

        {/* FINANCE */}
        {tab === 'finance' && (
          <FinanceTab ar={ar} addToast={addToast} />
        )}

        {/* WITHDRAWALS */}
        {tab === 'withdrawals' && (
          <WithdrawalsTab ar={ar} addToast={addToast} />
        )}

        {/* PAYMENT SETTINGS */}
        {tab === 'settings' && (
          <PaymentSettingsTab ar={ar} addToast={addToast} />
        )}
      </main>
    </div>
  );
}

// ── Blog Management Tab ─────────────────────────────────────────
function BlogManagementTab({ ar, addToast }) {
  const [posts, setPosts]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editPost, setEditPost] = useState(null);
  const [form, setForm] = useState({ title:'', titleEn:'', excerpt:'', excerptEn:'', content:'', contentEn:'', thumbnail:'📝', readTime:5, isPublished:true });

  const load = () => blogAPI.getAll().then(r => setPosts(r.data.posts || [])).finally(()=>setLoading(false));
  useEffect(()=>{ load(); },[]);

  const save = async () => {
    if (!form.title.trim()) return addToast(ar?'العنوان مطلوب':'Title required','error');
    try {
      if (editPost) { await blogManageAPI.update(editPost.id, form); addToast(ar?'تم التحديث ✅':'Updated ✅'); }
      else { await blogManageAPI.create(form); addToast(ar?'تم نشر المقال ✅':'Article published ✅'); }
      setShowForm(false); setEditPost(null);
      setForm({ title:'', titleEn:'', excerpt:'', excerptEn:'', content:'', contentEn:'', thumbnail:'📝', readTime:5, isPublished:true });
      load();
    } catch(err) { addToast(err.response?.data?.error||'Error','error'); }
  };

  const del = async (id) => {
    if (!window.confirm(ar?'حذف المقال؟':'Delete article?')) return;
    try { await blogManageAPI.delete(id); addToast(ar?'تم الحذف':'Deleted'); load(); }
    catch { addToast('Error','error'); }
  };

  const startEdit = (post) => {
    setEditPost(post);
    setForm({ title:post.title||'', titleEn:post.titleEn||'', excerpt:post.excerpt||'', excerptEn:post.excerptEn||'', content:post.content||'', contentEn:post.contentEn||'', thumbnail:post.thumbnail||'📝', readTime:post.readTime||5, isPublished:post.isPublished!==false });
    setShowForm(true);
  };

  const icons = ['📝','💡','🔧','📊','🤖','🎯','🚀','📱','🔒','☁️'];

  if (loading) return <div style={{padding:40,textAlign:'center'}}>⏳</div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <h2 style={{fontSize:22,fontWeight:800}}>📝 {ar?'إدارة المدونة':'Blog Management'} ({(posts||[]).length})</h2>
        <button className="btn btn-primary btn-sm" onClick={()=>{ setShowForm(!showForm); setEditPost(null); setForm({ title:'', titleEn:'', excerpt:'', excerptEn:'', content:'', contentEn:'', thumbnail:'📝', readTime:5, isPublished:true }); }}>
          {showForm?(ar?'إلغاء':'Cancel'):`+ ${ar?'مقال جديد':'New Article'}`}
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="card" style={{marginBottom:20}}>
          <div className="card-header"><span style={{fontWeight:700}}>{editPost?(ar?'تعديل المقال':'Edit Article'):(ar?'مقال جديد':'New Article')}</span></div>
          <div className="card-body">
            <div className="grid-2" style={{marginBottom:12}}>
              <div className="form-group">
                <label className="form-label">{ar?'العنوان (عربي)':'Title (Arabic)'} *</label>
                <input className="form-control" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} placeholder={ar?'عنوان المقال...':'Article title...'}/>
              </div>
              <div className="form-group">
                <label className="form-label">Title (English)</label>
                <input className="form-control" value={form.titleEn} onChange={e=>setForm(f=>({...f,titleEn:e.target.value}))} placeholder="Article title in English..."/>
              </div>
            </div>
            <div className="grid-2" style={{marginBottom:12}}>
              <div className="form-group">
                <label className="form-label">{ar?'ملخص (عربي)':'Excerpt (Arabic)'}</label>
                <textarea className="form-control" rows={2} value={form.excerpt} onChange={e=>setForm(f=>({...f,excerpt:e.target.value}))} style={{resize:'vertical'}} placeholder={ar?'ملخص قصير للمقال...':'Short summary...'}/>
              </div>
              <div className="form-group">
                <label className="form-label">Excerpt (English)</label>
                <textarea className="form-control" rows={2} value={form.excerptEn} onChange={e=>setForm(f=>({...f,excerptEn:e.target.value}))} style={{resize:'vertical'}} placeholder="Short summary in English..."/>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">{ar?'محتوى المقال (عربي)':'Content (Arabic)'}</label>
              <textarea className="form-control" rows={6} value={form.content} onChange={e=>setForm(f=>({...f,content:e.target.value}))} style={{resize:'vertical'}} placeholder={ar?'اكتب محتوى المقال هنا...':'Write article content here...'}/>
            </div>
            <div className="form-group">
              <label className="form-label">Content (English)</label>
              <textarea className="form-control" rows={4} value={form.contentEn} onChange={e=>setForm(f=>({...f,contentEn:e.target.value}))} style={{resize:'vertical'}} placeholder="Write English content here..."/>
            </div>
            <div className="grid-2" style={{marginBottom:12}}>
              <div className="form-group">
                <label className="form-label">{ar?'أيقونة المقال':'Article Icon'}</label>
                <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                  {(icons||[]).map(ic=>(
                    <div key={ic} onClick={()=>setForm(f=>({...f,thumbnail:ic}))}
                      style={{width:36,height:36,borderRadius:8,border:`2px solid ${form.thumbnail===ic?'var(--primary)':'var(--border)'}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,cursor:'pointer',background:form.thumbnail===ic?'rgba(245,200,66,.1)':'transparent'}}>
                      {ic}
                    </div>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">{ar?'وقت القراءة (دقيقة)':'Read Time (min)'}</label>
                <input className="form-control" type="number" min="1" value={form.readTime} onChange={e=>setForm(f=>({...f,readTime:+e.target.value}))}/>
              </div>
            </div>
            <label style={{display:'flex',alignItems:'center',gap:8,fontSize:14,cursor:'pointer',marginBottom:16}}>
              <input type="checkbox" checked={form.isPublished} onChange={e=>setForm(f=>({...f,isPublished:e.target.checked}))}/>
              {ar?'نشر المقال فوراً':'Publish immediately'}
            </label>
            <div style={{display:'flex',gap:8}}>
              <button className="btn btn-primary" onClick={save}>{ar?'💾 حفظ ونشر':'💾 Save & Publish'}</button>
              <button className="btn btn-outline" onClick={()=>{setShowForm(false);setEditPost(null);}}>{ar?'إلغاء':'Cancel'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Posts list */}
      {(posts||[]).length === 0 ? (
        <div style={{textAlign:'center',padding:40,color:'var(--text-muted)'}}>
          <div style={{fontSize:'3rem',marginBottom:12}}>📝</div>
          <p>{ar?'لا توجد مقالات. ابدأ بكتابة مقالك الأول!':'No articles yet. Start writing!'}</p>
        </div>
      ) : (
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          {(posts||[]).map(post=>(
            <div key={post.id} className="card">
              <div style={{padding:'14px 18px',display:'flex',gap:14,alignItems:'center'}}>
                <div style={{width:44,height:44,borderRadius:10,background:'rgba(245,200,66,.1)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,flexShrink:0}}>{post.thumbnail||'📝'}</div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontWeight:700,fontSize:14,marginBottom:3}}>{ar?post.title:(post.titleEn||post.title)}</div>
                  <div style={{fontSize:12,color:'var(--text-muted)',display:'flex',gap:10}}>
                    <span>{post.readTime} {ar?'دقيقة قراءة':'min read'}</span>
                    <span>•</span>
                    <span>{new Date(post.createdAt).toLocaleDateString(ar?'ar-IQ':'en-US')}</span>
                  </div>
                </div>
                <span className={`badge ${post.isPublished?'badge-success':'badge-warning'}`}>{post.isPublished?(ar?'منشور':'Published'):(ar?'مسودة':'Draft')}</span>
                <div style={{display:'flex',gap:6}}>
                  <button className="btn btn-outline btn-sm" onClick={()=>startEdit(post)}>✏️</button>
                  <button className="btn btn-danger btn-sm" onClick={()=>del(post.id)}>🗑</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Finance Tab ─────────────────────────────────────────────────
function FinanceTab({ ar, addToast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    financeAPI.dashboard().then(r => setData(r.data.finance)).catch(()=>addToast('Error','error')).finally(()=>setLoading(false));
  }, []);
  if (loading) return <div style={{padding:40,textAlign:'center'}}><div className="spinner"/></div>;
  if (!data) return null;
  return (
    <div className="fade-in">
      <h2 style={{fontSize:22,fontWeight:800,marginBottom:20}}>💰 {ar?'اللوحة المالية':'Financial Dashboard'}</h2>
      <div className="stats-grid" style={{marginBottom:24}}>
        {[
          ['💵',`$${(data.totalRevenue||0).toFixed(2)}`,ar?'إجمالي الإيرادات':'Total Revenue','rgba(245,200,66,.1)','var(--primary)'],
          ['🏫',`$${(data.platformRevenue||0).toFixed(2)}`,ar?'حصة المنصة':'Platform Share','rgba(59,130,246,.1)','var(--info)'],
          ['👨‍🏫',`$${(data.instructorRevenue||0).toFixed(2)}`,ar?'حصة المدربين':'Instructors Share','rgba(16,185,129,.1)','var(--success)'],
          ['📊',data.totalTransactions||0,ar?'إجمالي المعاملات':'Total Transactions','rgba(139,92,246,.1)','var(--purple)'],
        ].map(([icon,val,label,bg,color])=>(
          <div key={label} className="stat-card">
            <div className="stat-icon" style={{background:bg}}><span>{icon}</span></div>
            <div className="stat-info"><h3 style={{color}}>{val}</h3><p>{label}</p></div>
          </div>
        ))}
      </div>
      {data.recentPayments?.length > 0 && (
        <div className="card">
          <div className="card-header">
            <span style={{fontWeight:700}}>🕐 {ar?'آخر المعاملات':'Recent Transactions'}</span>
            <div style={{display:'flex',gap:8}}>
              <button className="btn btn-outline btn-sm" onClick={()=>{exportAPI.download('payments','csv');addToast(ar?'جاري التحميل...':'Downloading...','info');}}>📥 CSV</button>
              <button className="btn btn-outline btn-sm" onClick={()=>{exportAPI.download('payments','json');addToast(ar?'جاري التحميل...':'Downloading...','info');}}>📥 JSON</button>
            </div>
          </div>
          <div className="table-wrapper">
            <table className="table">
              <thead><tr>
                <th>{ar?'الفاتورة':'Invoice'}</th><th>{ar?'الطالب':'Student'}</th>
                <th>{ar?'الدورة':'Course'}</th><th>{ar?'المبلغ':'Amount'}</th>
                <th>{ar?'المدرب':'Instructor'}</th><th>{ar?'المنصة':'Platform'}</th>
                <th>{ar?'التاريخ':'Date'}</th><th>{ar?'الحالة':'Status'}</th>
              </tr></thead>
              <tbody>
                {(data?.recentPayments||[]).map(p=>(
                  <tr key={p.id}>
                    <td style={{fontSize:11,fontFamily:'monospace',color:'var(--primary)'}}>{p.invoiceNumber}</td>
                    <td style={{fontSize:13}}>{p.userName}</td>
                    <td style={{fontSize:12,color:'var(--text-muted)',maxWidth:120}}>{p.courseTitle}</td>
                    <td style={{fontWeight:800,color:'var(--primary)'}}>${p.amount?.toFixed(2)}</td>
                    <td style={{color:'var(--success)',fontWeight:700}}>${p.instructorEarnings?.toFixed(2)}</td>
                    <td style={{color:'var(--info)',fontWeight:700}}>${p.platformEarnings?.toFixed(2)}</td>
                    <td style={{fontSize:11}}>{p.createdAt?.slice(0,10)}</td>
                    <td><span className={`badge ${p.status==='completed'?'badge-success':p.status==='refunded'?'badge-danger':'badge-warning'}`}>{p.status}</span></td>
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

// ── Withdrawals Tab ─────────────────────────────────────────────
function WithdrawalsTab({ ar, addToast }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const reload = () => withdrawalsAPI.all().then(r=>setList(r.data.withdrawals||[])).finally(()=>setLoading(false));
  useEffect(()=>{ reload(); },[]);

  const update = async (id, status, note='') => {
    try { await withdrawalsAPI.update(id,{status,note}); addToast(ar?'تم التحديث ✅':'Updated ✅'); reload(); }
    catch(err){ addToast(err.response?.data?.error||'Error','error'); }
  };

  const badge = {pending:'badge-warning',approved:'badge-info',paid:'badge-success',rejected:'badge-danger'};
  const statusLabel = {pending:ar?'بانتظار':'Pending',approved:ar?'موافق':'Approved',paid:ar?'تم الدفع':'Paid',rejected:ar?'مرفوض':'Rejected'};
  const methods = {paypal:'PayPal',bank:ar?'بنكي':'Bank',zain_cash:'Zain Cash',qi_card:'Qi Card',western_union:'Western Union'};

  const filtered = filter==='all' ? list : list.filter(w=>w.status===filter);

  if (loading) return <div style={{padding:40,textAlign:'center'}}><div className="spinner"/></div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <h2 style={{fontSize:22,fontWeight:800}}>📤 {ar?'طلبات السحب':'Withdrawal Requests'}</h2>
        <div style={{display:'flex',gap:6}}>
          {['all','pending','approved','paid','rejected'].map(s=>(
            <button key={s} onClick={()=>setFilter(s)}
              className={`btn btn-sm ${filter===s?'btn-primary':'btn-outline'}`} style={{fontSize:11}}>
              {s==='all'?(ar?'الكل':'All'):statusLabel[s]} ({s==='all'?(list||[]).length:list.filter(w=>w.status===s).length})
            </button>
          ))}
        </div>
      </div>
      {(filtered||[]).length===0 ? (
        <div style={{textAlign:'center',padding:40,color:'var(--text-muted)'}}>
          <div style={{fontSize:'3rem',marginBottom:10}}>📤</div>
          <p>{ar?'لا توجد طلبات سحب':'No withdrawal requests'}</p>
        </div>
      ) : (
        <div className="card table-wrapper">
          <table className="table">
            <thead><tr>
              <th>{ar?'المدرب':'Instructor'}</th>
              <th>{ar?'المبلغ':'Amount'}</th>
              <th>{ar?'الطريقة':'Method'}</th>
              <th>{ar?'الحساب / الرقم':'Account'}</th>
              <th>{ar?'تاريخ الطلب':'Date'}</th>
              <th>{ar?'الحالة':'Status'}</th>
              <th>{ar?'إجراء':'Action'}</th>
            </tr></thead>
            <tbody>
              {(filtered||[]).map(wd=>(
                <tr key={wd.id} style={{background: wd.status==='pending'?'rgba(245,200,66,.04)':'transparent'}}>
                  <td>
                    <div style={{fontWeight:700,fontSize:13}}>{wd.userName}</div>
                    <div style={{fontSize:11,color:'var(--text-muted)'}}>{wd.userId}</div>
                  </td>
                  <td style={{fontWeight:900,color:'var(--primary)',fontSize:16}}>${wd.amount.toFixed(2)}</td>
                  <td><span className="badge badge-info" style={{fontSize:11}}>{methods[wd.method]||wd.method}</span></td>
                  <td style={{fontSize:12,maxWidth:160}}>
                    <div style={{wordBreak:'break-all',color:'var(--text-secondary)'}}>{wd.accountDetails}</div>
                  </td>
                  <td style={{fontSize:11}}>{wd.requestedAt?.slice(0,10)}</td>
                  <td><span className={`badge ${badge[wd.status]||'badge-info'}`}>{statusLabel[wd.status]||wd.status}</span></td>
                  <td>
                    {wd.status==='pending' ? (
                      <div style={{display:'flex',gap:4,flexDirection:'column'}}>
                        <button className="btn btn-success btn-sm" onClick={()=>update(wd.id,'paid',ar?'تم التحويل بنجاح':'Transfer completed')}>
                          ✅ {ar?'تم الدفع':'Mark Paid'}
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={()=>{const note=window.prompt(ar?'سبب الرفض:':'Rejection reason:','');if(note!==null) update(wd.id,'rejected',note);}}>
                          ❌ {ar?'رفض':'Reject'}
                        </button>
                      </div>
                    ) : (
                      <div style={{fontSize:11,color:'var(--text-muted)'}}>
                        {wd.processedAt?.slice(0,10)||'–'}
                        {wd.note && <div style={{color:wd.status==='paid'?'var(--success)':'var(--danger)',marginTop:3}}>{wd.note}</div>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Payment Settings Tab ────────────────────────────────────────
function PaymentSettingsTab({ ar, addToast }) {
  const [settings, setSettings] = useState({instructorShare:80,platformShare:20,currency:'USD'});
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);

  useEffect(()=>{ financeAPI.settings().then(r=>setSettings(r.data.settings)).finally(()=>setLoading(false)); },[]);

  const save = async () => {
    if ((settings.instructorShare||0)+(settings.platformShare||0)!==100)
      return addToast(ar?'المجموع يجب أن يكون 100%':'Must sum to 100%','error');
    setSaving(true);
    try { await financeAPI.updateSettings(settings); addToast(ar?'تم حفظ الإعدادات ✅':'Settings saved ✅'); }
    catch(err){ addToast(err.response?.data?.error||'Error','error'); }
    finally { setSaving(false); }
  };

  if (loading) return <div style={{padding:40,textAlign:'center'}}><div className="spinner"/></div>;

  return (
    <div className="fade-in" style={{maxWidth:580}}>
      <h2 style={{fontSize:22,fontWeight:800,marginBottom:20}}>⚙️ {ar?'إعدادات نظام الدفع':'Payment Settings'}</h2>
      <div className="card">
        <div className="card-header"><span style={{fontWeight:700}}>💹 {ar?'توزيع الإيرادات':'Revenue Sharing'}</span></div>
        <div className="card-body">
          <div style={{background:'var(--bg-primary)',borderRadius:10,padding:16,marginBottom:20}}>
            <div style={{fontSize:13,color:'var(--text-muted)',marginBottom:8}}>{ar?'مثال على دورة بسعر $100:':'Example for a $100 course:'}</div>
            <div style={{display:'flex',gap:20,alignItems:'center'}}>
              <div style={{textAlign:'center'}}>
                <div style={{fontSize:24,fontWeight:900,color:'var(--success)'}}>${settings.instructorShare}</div>
                <div style={{fontSize:11,color:'var(--text-muted)'}}>{ar?'للمدرب':'Instructor'}</div>
              </div>
              <div style={{fontSize:20,color:'var(--border)'}}>+</div>
              <div style={{textAlign:'center'}}>
                <div style={{fontSize:24,fontWeight:900,color:'var(--info)'}}>${settings.platformShare}</div>
                <div style={{fontSize:11,color:'var(--text-muted)'}}>{ar?'للمنصة':'Platform'}</div>
              </div>
              <div style={{fontSize:20,color:'var(--border)'}}>= $100</div>
            </div>
          </div>
          <div className="grid-2" style={{marginBottom:14}}>
            <div className="form-group">
              <label className="form-label">{ar?'نسبة المدرب (%)':'Instructor % '}</label>
              <input className="form-control" type="number" min="0" max="100" value={settings.instructorShare}
                onChange={e=>setSettings(s=>({...s,instructorShare:+e.target.value,platformShare:100-+e.target.value}))}/>
            </div>
            <div className="form-group">
              <label className="form-label">{ar?'نسبة المنصة (%)':'Platform %'}</label>
              <input className="form-control" type="number" min="0" max="100" value={settings.platformShare}
                onChange={e=>setSettings(s=>({...s,platformShare:+e.target.value,instructorShare:100-+e.target.value}))}/>
            </div>
          </div>
          <div style={{display:'flex',gap:8,marginBottom:16,flexWrap:'wrap'}}>
            {[[80,20,'80/20'],[75,25,'75/25'],[90,10,'90/10'],[70,30,'70/30']].map(([inst,plat,label])=>(
              <button key={label} className="btn btn-outline btn-sm" style={{fontSize:12}}
                onClick={()=>setSettings(s=>({...s,instructorShare:inst,platformShare:plat}))}>
                {ar?`مدرب ${inst}% / منصة ${plat}%`:`Instructor ${inst}% / Platform ${plat}%`}
              </button>
            ))}
          </div>
          <div className="form-group" style={{marginBottom:16}}>
            <label className="form-label">{ar?'العملة':'Currency'}</label>
            <select className="form-control" value={settings.currency} onChange={e=>setSettings(s=>({...s,currency:e.target.value}))}>
              <option value="USD">USD – دولار أمريكي</option>
              <option value="IQD">IQD – دينار عراقي</option>
              <option value="EUR">EUR – يورو</option>
            </select>
          </div>
          <button className="btn btn-primary" style={{width:'100%',justifyContent:'center',padding:13}} onClick={save} disabled={saving}>
            {saving?(ar?'جاري الحفظ...':'Saving...'):(ar?'💾 حفظ إعدادات الدفع':'💾 Save Payment Settings')}
          </button>
        </div>
      </div>
    </div>
  );
}
