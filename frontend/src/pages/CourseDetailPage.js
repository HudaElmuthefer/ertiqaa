import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';
import { Spinner } from '../components/index';
import { coursesAPI, enrollmentsAPI, paymentsAPI, reviewsAPI } from '../api';

export default function CourseDetailPage() {
  const { id } = useParams(); const { user, lang, addToast } = useApp(); const t = useT(lang); const nav = useNavigate(); const ar = lang === 'ar';
  const [course, setCourse] = useState(null); const [loading, setLoading] = useState(true); const [enrolled, setEnrolled] = useState(false);
  const [tab, setTab] = useState('overview'); const [coupon, setCoupon] = useState(''); const [discount, setDiscount] = useState(0);
  const [review, setReview] = useState({ rating: 5, comment: '' });

  useEffect(() => {
    coursesAPI.getOne(id).then(r => {
      setCourse(r.data.course);
      if (user) enrollmentsAPI.myEnrollments().then(er => setEnrolled(er.data.enrollments.some(e => e.courseId === r.data.course.id)));
    }).catch(() => nav('/courses')).finally(() => setLoading(false));
  }, [id, user]);

  const handleEnroll = async () => {
    if (!user) { nav('/login'); return; }
    try {
      if (course.isFree) {
        await enrollmentsAPI.enroll(course.id);
        addToast(ar ? 'تم التسجيل! 🎉' : 'Enrolled! 🎉');
        setEnrolled(true);
      } else {
        // Redirect to payment page
        const params = coupon ? `?coupon=${coupon}` : '';
        nav(`/pay/${course.id}${params}`);
      }
    } catch (err) { addToast(err.response?.data?.error || t('error'), 'error'); }
  };

  const applyCoupon = async () => {
    try { const res = await paymentsAPI.validate(coupon, course.id); setDiscount(res.data.coupon.discountValue); addToast(ar ? `خصم ${res.data.coupon.discountValue}%!` : `${res.data.coupon.discountValue}% off!`); }
    catch (err) { addToast(err.response?.data?.error || (ar ? 'كوبون غير صالح' : 'Invalid coupon'), 'error'); }
  };

  const submitReview = async () => {
    if (!user) { nav('/login'); return; }
    try { await reviewsAPI.create({ courseId: course.id, ...review }); addToast(ar ? 'شكراً على تقييمك!' : 'Review submitted!'); const res = await coursesAPI.getOne(id); setCourse(res.data.course); }
    catch (err) { addToast(err.response?.data?.error || t('error'), 'error'); }
  };

  if (loading) return <Spinner />;
  if (!course) return null;

  const finalPrice = course.price * (1 - discount / 100);
  const levels = { beginner: ar?'مبتدئ':'Beginner', intermediate: ar?'متوسط':'Intermediate', advanced: ar?'متقدم':'Advanced' };

  return (
    <div>
      {/* Back button */}
      <div style={{ background:'var(--bg-secondary)', borderBottom:'1px solid var(--border)', padding:'12px 24px' }}>
        <div style={{ maxWidth:1380, margin:'0 auto' }}>
          <button className="btn btn-outline btn-sm" onClick={() => nav(-1)}>← {ar?'رجوع':'Back'}</button>
        </div>
      </div>
      <div style={{ background:'var(--bg-secondary)',borderBottom:'1px solid var(--border)',padding:'32px 24px' }}>
        <div style={{ maxWidth:1380,margin:'0 auto',display:'grid',gridTemplateColumns:'1fr 340px',gap:40,alignItems:'start' }}>
          <div>
            <div style={{ display:'flex',gap:8,marginBottom:14,flexWrap:'wrap' }}>
              <span className="badge badge-primary">{ar?course.category?.name:(course.category?.nameEn||course.category?.name)}</span>
              {course.badge==='hot'&&<span className="badge badge-warning">🔥 HOT</span>}
              {course.isFree&&<span className="badge badge-success">{ar?'مجاني':'Free'}</span>}
              <span className="badge badge-info">{levels[course.level]}</span>
            </div>
            <h1 style={{ fontSize:'clamp(1.4rem,2.5vw,1.9rem)',fontWeight:800,lineHeight:1.3,marginBottom:12 }}>{ar?course.title:(course.titleEn||course.title)}</h1>
            <p style={{ color:'var(--text-secondary)',lineHeight:1.7,fontSize:14,marginBottom:16 }}>{ar?course.description:(course.descriptionEn||course.description)}</p>
            <div style={{ display:'flex',gap:16,fontSize:13,color:'var(--text-muted)',flexWrap:'wrap',marginBottom:14 }}>
              <span style={{ color:'#f59e0b' }}>{'★'.repeat(Math.round(course.rating||0))} {course.rating?.toFixed(1)}</span>
              <span>({course.reviewsCount?.toLocaleString()} {ar?'تقييم':'reviews'})</span>
              <span>👥 {course.studentsCount?.toLocaleString()} {ar?'طالب':'students'}</span>
              <span>⏱️ {course.duration}</span>
              <span>🎬 {course.lecturesCount} {ar?'محاضرة':'lectures'}</span>
            </div>
            {course.instructor&&(
              <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                <div className="avatar" style={{ background:course.instructor.color||'#3B82F6',width:36,height:36 }}>{course.instructor.avatar||course.instructor.name?.charAt(0)}</div>
                <div><div style={{ fontSize:13,fontWeight:600 }}>{course.instructor.name}</div><div style={{ fontSize:11,color:'var(--text-muted)' }}>⭐ {course.instructor.rating} · {course.instructor.totalStudents?.toLocaleString()} {ar?'طالب':'students'}</div></div>
              </div>
            )}
          </div>
          {/* Enroll Card */}
          <div className="enroll-card">
            <div style={{ height:150,background:'linear-gradient(135deg,#1e3a5f,#2d4a6e)',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'3rem',marginBottom:16 }}>{course.thumbnail}</div>
            <div style={{ marginBottom:12 }}>
              <span style={{ fontSize:'1.8rem',fontWeight:900,color:course.isFree?'var(--success)':'var(--primary)' }}>{course.isFree?(ar?'مجاني':'Free'):`$${finalPrice.toFixed(2)}`}</span>
              {!course.isFree&&discount>0&&<span style={{ fontSize:12,color:'var(--text-muted)',textDecoration:'line-through',marginInlineStart:8 }}>${course.price}</span>}
              {discount>0&&<span style={{ fontSize:12,fontWeight:700,color:'var(--success)',marginInlineStart:6 }}>-{discount}%</span>}
            </div>
            {!course.isFree&&!enrolled&&<div style={{ display:'flex',gap:6,marginBottom:12 }}><input className="form-control" placeholder={t('applyCoupon')} value={coupon} onChange={e=>setCoupon(e.target.value)} style={{ flex:1,fontSize:13 }}/><button className="btn btn-outline btn-sm" onClick={applyCoupon}>{t('applyCoupon')}</button></div>}
            {['instructor','super_admin','admin'].includes(user?.role) ? (
              <div style={{ background:'rgba(245,200,66,.08)',border:'1px solid rgba(245,200,66,.3)',borderRadius:8,padding:'12px 14px',textAlign:'center',fontSize:13,fontWeight:600,color:'var(--primary)' }}>
                🎓 {ar?'أنت مدرب — يمكنك عرض المحتوى من لوحتك':'You are an instructor — view content from your panel'}
              </div>
            ) : enrolled?(
              <><div style={{ background:'rgba(16,185,129,.1)',border:'1px solid var(--success)',borderRadius:8,padding:'10px 14px',textAlign:'center',color:'var(--success)',fontWeight:700,marginBottom:12,fontSize:13 }}>✅ {t('alreadyEnrolled')}</div><button className="btn btn-primary" style={{ width:'100%',justifyContent:'center',padding:12 }} onClick={()=>nav('/dashboard')}>{t('goToDashboard')}</button></>
            ):(
              <button className="btn btn-primary" style={{ width:'100%',justifyContent:'center',padding:13,fontSize:15 }} onClick={handleEnroll}>{course.isFree?(ar?'التسجيل المجاني':'Enroll Free'):`${t('buyNow')} – $${finalPrice.toFixed(2)}`}</button>
            )}
            <div style={{ marginTop:12,fontSize:12,color:'var(--text-muted)',display:'flex',flexDirection:'column',gap:6 }}>
              <span>✅ {t('moneyBack')}</span><span>📱 {t('lifetimeAccess')}</span><span>🏆 {ar?'شهادة عند الإتمام':'Certificate on Completion'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ maxWidth:920,margin:'0 auto',padding:'28px 24px' }}>
        <div className="tabs">
          {[[ar?'نظرة عامة':'Overview','overview'],[ar?'المنهج':'Curriculum','curriculum'],[ar?'التقييمات':'Reviews','reviews']].map(([label,key])=>(
            <button key={key} className={`tab ${tab===key?'active':''}`} onClick={()=>setTab(key)}>{label}</button>
          ))}
        </div>
        {tab==='overview'&&<div><h3 style={{ marginBottom:12 }}>{t('whatYouLearn')}</h3><div className="grid-2" style={{ marginBottom:20 }}>{(ar?['مهارات React 19 المتقدمة','بناء APIs احترافية','إدارة قواعد البيانات','نشر التطبيقات','أفضل ممارسات الأمان','مشاريع portfolio حقيقية']:['Advanced React 19 skills','Building professional APIs','Database management','App deployment','Security best practices','Real portfolio projects']).map(item=><div key={item} style={{ display:'flex',gap:8,fontSize:14 }}><span style={{ color:'var(--success)' }}>✓</span><span>{item}</span></div>)}</div></div>}
        {tab==='curriculum'&&<div>{(course.curriculum||[]).map((sec,i)=><div key={sec.id} className="curr-section"><div className="curr-section-header"><span>{i+1}. {ar?sec.title:(sec.titleEn||sec.title)}</span><span style={{ fontSize:12,color:'var(--text-muted)' }}>{(sec.lectures||[]).length} {ar?'محاضرة':'lectures'}</span></div>{(sec.lectures||[]).map(lec=><div key={lec.id} className="curr-lecture"><span className="lec-icon">🎬</span><span style={{ flex:1 }}>{ar?lec.title:(lec.titleEn||lec.title)}</span>{lec.isFree&&<span className="badge badge-success" style={{ fontSize:10 }}>{ar?'مجاني':'Free'}</span>}<span className="lec-dur">{lec.duration}</span></div>)}</div>)}</div>}
        {tab==='reviews'&&<div><div style={{ display:'flex',gap:20,marginBottom:20,alignItems:'center' }}><div style={{ textAlign:'center' }}><div style={{ fontSize:'3rem',fontWeight:900,color:'var(--primary)' }}>{course.rating?.toFixed(1)}</div><div style={{ color:'#f59e0b' }}>★★★★★</div><div style={{ fontSize:12,color:'var(--text-muted)' }}>({course.reviewsCount})</div></div></div>
          {user&&enrolled&&<div className="card" style={{ marginBottom:20 }}><div className="card-body"><h4 style={{ marginBottom:12 }}>{t('addReview')}</h4><div style={{ display:'flex',gap:4,marginBottom:12 }}>{[1,2,3,4,5].map(s=><button key={s} onClick={()=>setReview(r=>({...r,rating:s}))} style={{ fontSize:'1.5rem',background:'none',border:'none',cursor:'pointer',color:s<=review.rating?'#f59e0b':'var(--border)' }}>★</button>)}</div><textarea className="form-control" rows={3} placeholder={ar?'شارك تجربتك...':'Share your experience...'} value={review.comment} onChange={e=>setReview(r=>({...r,comment:e.target.value}))} style={{ resize:'vertical',marginBottom:10 }}/><button className="btn btn-primary btn-sm" onClick={submitReview}>{t('submitReview')}</button></div></div>}
          <div style={{ display:'flex',flexDirection:'column',gap:12 }}>{(course.reviews||[]).map(rev=><div key={rev.id} className="card"><div className="card-body"><div style={{ display:'flex',gap:10,marginBottom:8 }}><div className="avatar" style={{ background:'#3B82F6',width:36,height:36,fontSize:13 }}>{rev.userName?.charAt(0)}</div><div><div style={{ fontWeight:600,fontSize:13 }}>{rev.userName}</div><div style={{ color:'#f59e0b',fontSize:12 }}>{'★'.repeat(rev.rating)}</div></div></div><p style={{ fontSize:13,color:'var(--text-secondary)',lineHeight:1.7 }}>{rev.comment}</p></div></div>)}</div>
        </div>}
      </div>
    </div>
  );
}
