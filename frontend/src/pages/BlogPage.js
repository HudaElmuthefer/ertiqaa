import { useState, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';
import { Spinner, EmptyState, Footer } from '../components/index';
import { blogAPI, blogManageAPI } from '../api';

export default function BlogPage() {
  const { lang, user, addToast } = useApp();
  const t = useT(lang);
  const ar = lang === 'ar';

  const canManage = user && ['super_admin','admin','instructor'].includes(user.role);

  const [posts,    setPosts]   = useState([]);
  const [search,   setSearch]  = useState('');
  const [loading,  setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editPost, setEditPost] = useState(null);
  const [viewPost, setViewPost] = useState(null);
  const [saving,   setSaving]  = useState(false);

  const emptyForm = { title:'', titleEn:'', excerpt:'', excerptEn:'', content:'', contentEn:'', thumbnail:'📝', readTime:5, isPublished:true };
  const [form, setForm] = useState(emptyForm);

  const load = () => {
    setLoading(true);
    blogAPI.getAll({ search }).then(r => setPosts(r.data.posts || [])).finally(() => setLoading(false));
  };
  useEffect(load, [search]);

  const openNew = () => {
    setEditPost(null);
    setForm(emptyForm);
    setShowForm(true);
    setViewPost(null);
  };

  const openEdit = (post, e) => {
    e.stopPropagation();
    setEditPost(post);
    setForm({
      title: post.title||'', titleEn: post.titleEn||'',
      excerpt: post.excerpt||'', excerptEn: post.excerptEn||'',
      content: post.content||'', contentEn: post.contentEn||'',
      thumbnail: post.thumbnail||'📝', readTime: post.readTime||5,
      isPublished: post.isPublished !== false
    });
    setShowForm(true);
    setViewPost(null);
  };

  const save = async () => {
    if (!form.title.trim()) return addToast(ar?'العنوان مطلوب':'Title required','error');
    setSaving(true);
    try {
      if (editPost) {
        await blogManageAPI.update(editPost.id, form);
        addToast(ar?'تم تحديث المقال ✅':'Article updated ✅');
      } else {
        await blogManageAPI.create(form);
        addToast(ar?'تم نشر المقال ✅':'Article published ✅');
      }
      setShowForm(false); setEditPost(null); setForm(emptyForm);
      load();
    } catch(err) {
      addToast(err.response?.data?.error || t('error'), 'error');
    }
    setSaving(false);
  };

  const del = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm(ar?'حذف هذا المقال نهائياً؟':'Delete this article permanently?')) return;
    try { await blogManageAPI.delete(id); addToast(ar?'تم الحذف':'Deleted'); load(); }
    catch { addToast(t('error'),'error'); }
  };

  const togglePublish = async (post, e) => {
    e.stopPropagation();
    try {
      await blogManageAPI.update(post.id, { ...post, isPublished: !post.isPublished });
      addToast(ar?(post.isPublished?'تم إلغاء النشر':'تم النشر ✅'):(post.isPublished?'Unpublished':'Published ✅'));
      load();
    } catch { addToast(t('error'),'error'); }
  };

  const icons = ['📝','💡','🔧','📊','🤖','🎯','🚀','📱','🔒','☁️','📐','🌐','🎨','📘','💼'];
  const bgColors = {
    blue:'linear-gradient(135deg,#1e3a5f,#1d4ed825)',
    teal:'linear-gradient(135deg,#0d3330,#14B8A625)',
    coral:'linear-gradient(135deg,#3d1a0a,#EA580C25)',
    purple:'linear-gradient(135deg,#2d1b5e,#7C3AED25)',
    green:'linear-gradient(135deg,#0a2d1e,#10B98125)',
  };

  return (
    <div>
      {/* Header */}
      <div style={{ background:'var(--bg-secondary)', borderBottom:'1px solid var(--border)', padding:'48px 24px', textAlign:'center' }}>
        <div style={{ maxWidth:1380, margin:'0 auto' }}>
          <div className="section-tag">{ar?'مدونة ارتقاء':'Ertiqaa Blog'}</div>
          <h1 className="section-title" style={{ marginTop:10 }}>{t('blogTitle')}</h1>
          <p style={{ color:'var(--text-muted)', marginTop:8, marginBottom:20, fontSize:14 }}>{t('blogSub')}</p>
          <div style={{ maxWidth:400, margin:'0 auto', display:'flex', gap:8 }}>
            <input className="form-control" placeholder={t('searchArticles')} value={search} onChange={e=>setSearch(e.target.value)}/>
            {canManage && (
              <button className="btn btn-primary" onClick={openNew} style={{ whiteSpace:'nowrap' }}>
                + {ar?'مقال جديد':'New Article'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="section">
        <div style={{ maxWidth:1380, margin:'0 auto' }}>

          {/* ── WRITE / EDIT FORM ── */}
          {showForm && canManage && (
            <div className="card" style={{ marginBottom:28, border:'2px solid var(--primary)' }}>
              <div className="card-header" style={{ background:'rgba(245,200,66,.06)' }}>
                <h3 style={{ fontWeight:800, fontSize:17 }}>
                  {editPost?(ar?'✏️ تعديل المقال':'✏️ Edit Article'):(ar?'📝 كتابة مقال جديد':'📝 New Article')}
                </h3>
                <button onClick={()=>{setShowForm(false);setEditPost(null);setForm(emptyForm);}}
                  style={{ background:'none', border:'none', fontSize:22, cursor:'pointer', color:'var(--text-muted)' }}>×</button>
              </div>
              <div className="card-body">
                {/* Titles */}
                <div className="grid-2" style={{ marginBottom:14 }}>
                  <div className="form-group" style={{ margin:0 }}>
                    <label className="form-label">{ar?'العنوان بالعربية':'Arabic Title'} *</label>
                    <input className="form-control" value={form.title}
                      onChange={e=>setForm(f=>({...f,title:e.target.value}))}
                      placeholder={ar?'عنوان المقال بالعربية...':'Arabic article title...'}/>
                  </div>
                  <div className="form-group" style={{ margin:0 }}>
                    <label className="form-label">English Title</label>
                    <input className="form-control" value={form.titleEn}
                      onChange={e=>setForm(f=>({...f,titleEn:e.target.value}))}
                      placeholder="English article title..."/>
                  </div>
                </div>

                {/* Excerpts */}
                <div className="grid-2" style={{ marginBottom:14 }}>
                  <div className="form-group" style={{ margin:0 }}>
                    <label className="form-label">{ar?'ملخص بالعربية':'Arabic Excerpt'}</label>
                    <textarea className="form-control" rows={2} value={form.excerpt}
                      onChange={e=>setForm(f=>({...f,excerpt:e.target.value}))}
                      style={{ resize:'vertical' }}
                      placeholder={ar?'ملخص قصير للمقال...':'Short summary...'}/>
                  </div>
                  <div className="form-group" style={{ margin:0 }}>
                    <label className="form-label">English Excerpt</label>
                    <textarea className="form-control" rows={2} value={form.excerptEn}
                      onChange={e=>setForm(f=>({...f,excerptEn:e.target.value}))}
                      style={{ resize:'vertical' }}
                      placeholder="Short summary in English..."/>
                  </div>
                </div>

                {/* Content */}
                <div className="form-group">
                  <label className="form-label">{ar?'محتوى المقال (عربي)':'Article Content (Arabic)'}</label>
                  <textarea className="form-control" rows={7} value={form.content}
                    onChange={e=>setForm(f=>({...f,content:e.target.value}))}
                    style={{ resize:'vertical', fontFamily:'inherit', lineHeight:1.8 }}
                    placeholder={ar?'اكتب محتوى مقالك هنا... يمكنك استخدام عدة فقرات.':'Write your article content here...'}/>
                </div>
                <div className="form-group">
                  <label className="form-label">Article Content (English)</label>
                  <textarea className="form-control" rows={5} value={form.contentEn}
                    onChange={e=>setForm(f=>({...f,contentEn:e.target.value}))}
                    style={{ resize:'vertical', fontFamily:'inherit', lineHeight:1.8 }}
                    placeholder="Write English content here..."/>
                </div>

                {/* Icon + ReadTime + Publish */}
                <div style={{ display:'flex', gap:20, alignItems:'flex-start', flexWrap:'wrap', marginBottom:18 }}>
                  <div>
                    <label className="form-label">{ar?'أيقونة المقال':'Article Icon'}</label>
                    <div style={{ display:'flex', gap:6, flexWrap:'wrap', maxWidth:300 }}>
                      {(icons||[]).map(ic=>(
                        <div key={ic} onClick={()=>setForm(f=>({...f,thumbnail:ic}))}
                          style={{ width:38, height:38, borderRadius:8, border:`2px solid ${form.thumbnail===ic?'var(--primary)':'var(--border)'}`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, cursor:'pointer', background:form.thumbnail===ic?'rgba(245,200,66,.12)':'transparent', transition:'all .15s' }}>
                          {ic}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="form-label">{ar?'وقت القراءة (دقيقة)':'Read Time (min)'}</label>
                    <input className="form-control" type="number" min="1" max="60" style={{ width:100 }}
                      value={form.readTime} onChange={e=>setForm(f=>({...f,readTime:+e.target.value}))}/>
                  </div>
                  <div style={{ paddingTop:28 }}>
                    <label style={{ display:'flex', alignItems:'center', gap:10, cursor:'pointer', fontSize:14 }}>
                      <input type="checkbox" checked={form.isPublished} onChange={e=>setForm(f=>({...f,isPublished:e.target.checked}))}
                        style={{ width:16, height:16 }}/>
                      <span style={{ fontWeight:600 }}>{ar?'نشر فوراً':'Publish immediately'}</span>
                    </label>
                    {!form.isPublished && <div style={{ fontSize:11, color:'var(--warning)', marginTop:4 }}>📝 {ar?'سيُحفظ كمسودة':'Will be saved as draft'}</div>}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display:'flex', gap:10, paddingTop:16, borderTop:'1px solid var(--border)' }}>
                  <button className="btn btn-primary" onClick={save} disabled={saving} style={{ minWidth:140, justifyContent:'center' }}>
                    {saving ? (ar?'جاري الحفظ...':'Saving...') : (ar?'💾 حفظ ونشر':'💾 Save & Publish')}
                  </button>
                  <button className="btn btn-outline" onClick={()=>{setShowForm(false);setEditPost(null);setForm(emptyForm);}}>
                    {ar?'إلغاء':'Cancel'}
                  </button>
                  {editPost && (
                    <button className="btn btn-danger" style={{ marginInlineStart:'auto' }}
                      onClick={e=>del(editPost.id,e)}>
                      🗑 {ar?'حذف المقال':'Delete Article'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── POSTS GRID ── */}
          {loading ? <Spinner/> : (posts||[]).length===0 ? (
            <EmptyState icon="📝" title={ar?'لا توجد مقالات':'No articles yet'}
              sub={canManage?(ar?'اضغط "+ مقال جديد" لكتابة أول مقال':'Click "+ New Article" to write the first one'):undefined}/>
          ) : (
            <div className="grid-3">
              {(posts||[]).map(post => (
                <div key={post.id} className="card" style={{ cursor:'pointer', transition:'var(--transition)', position:'relative' }}
                  onClick={()=>setViewPost(viewPost?.id===post.id?null:post)}
                  onMouseEnter={e=>e.currentTarget.style.transform='translateY(-3px)'}
                  onMouseLeave={e=>e.currentTarget.style.transform='none'}>

                  {/* Thumbnail */}
                  <div style={{ height:140, background:bgColors[post.thumbnailColor||'blue']||bgColors.blue, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'2.5rem', position:'relative' }}>
                    {post.thumbnail||'📝'}
                    {/* Status badge */}
                    {canManage && (
                      <span className={`badge ${post.isPublished?'badge-success':'badge-warning'}`}
                        style={{ position:'absolute', top:8, insetInlineStart:8, fontSize:10 }}>
                        {post.isPublished?(ar?'منشور':'Published'):(ar?'مسودة':'Draft')}
                      </span>
                    )}
                  </div>

                  {/* Body */}
                  <div className="card-body">
                    <div style={{ fontSize:14, fontWeight:700, lineHeight:1.5, marginBottom:6 }}>
                      {ar?post.title:(post.titleEn||post.title)}
                    </div>
                    <p style={{ fontSize:12, color:'var(--text-muted)', lineHeight:1.7, marginBottom:10 }}>
                      {ar?post.excerpt:(post.excerptEn||post.excerpt)}
                    </p>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'var(--text-muted)', marginBottom: canManage?10:0 }}>
                      <span>{post.author?.name} · {post.readTime} {t('minRead')}</span>
                      <span>{new Date(post.createdAt).toLocaleDateString(ar?'ar-IQ':'en-US')}</span>
                    </div>

                    {/* Admin/Instructor actions */}
                    {canManage && (
                      <div style={{ display:'flex', gap:6, paddingTop:10, borderTop:'1px solid var(--border)' }}>
                        <button className="btn btn-primary btn-sm" style={{ flex:1, justifyContent:'center' }}
                          onClick={e=>openEdit(post,e)}>
                          ✏️ {ar?'تعديل':'Edit'}
                        </button>
                        <button className={`btn btn-sm ${post.isPublished?'btn-outline':'btn-success'}`}
                          style={{ flex:1, justifyContent:'center' }}
                          onClick={e=>togglePublish(post,e)}>
                          {post.isPublished?(ar?'إلغاء النشر':'Unpublish'):(ar?'🚀 نشر':'🚀 Publish')}
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={e=>del(post.id,e)} title={ar?'حذف':'Delete'}>
                          🗑
                        </button>
                      </div>
                    )}

                    {/* Expanded content */}
                    {viewPost?.id === post.id && (
                      <div style={{ marginTop:14, paddingTop:14, borderTop:'1px solid var(--border)', fontSize:13, lineHeight:1.9, color:'var(--text-secondary)', whiteSpace:'pre-wrap' }}
                        onClick={e=>e.stopPropagation()}>
                        {ar?(post.content||post.excerpt):(post.contentEn||post.content||post.excerptEn||post.excerpt)||ar?'لا يوجد محتوى كامل':'No full content yet.'}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer lang={lang}/>
    </div>
  );
}
