import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useT } from '../translations';
import { Footer } from '../components/index';

export default function AboutPage() {
  const { lang } = useApp(); const t = useT(lang); const nav = useNavigate(); const ar = lang === 'ar';
  const values = ar ? [['🎯','الجودة أولاً','نلتزم بأعلى معايير المحتوى التعليمي'],['🤝','الشمولية','التعليم حق للجميع بغض النظر عن الموقع'],['🚀','الابتكار','نوظّف أحدث تقنيات الذكاء الاصطناعي'],['🏆','النتائج','نقيس نجاحنا بنجاح طلابنا'],['🔒','الثقة','شهاداتنا معترف بها عالمياً'],['💡','التمكين','نمكّن المدربين من بناء دخل مستدام']] : [['🎯','Quality First','Highest educational content standards'],['🤝','Inclusivity','Education for everyone regardless of location'],['🚀','Innovation','Leveraging the latest AI technologies'],['🏆','Results','We measure success by student success'],['🔒','Trust','Globally recognized certificates'],['💡','Empowerment','Empowering instructors to build sustainable income']];
  const team = [
    { name: ar?'أحمد الشمري':'Ahmed Al-Shammari', role: ar?'المؤسس والرئيس التنفيذي':'Co-Founder & CEO', color:'#3B82F6', avatar:'أ' },
    { name: ar?'سارة المنصوري':'Sara Al-Mansouri', role: ar?'مدير المحتوى التعليمي':'Head of Content', color:'#8B5CF6', avatar:'س' },
    { name: ar?'هدى عبد العظيم':'Huda Elmuthefer', role: ar?'رئيسة قسم التقنية':'Head of Technology', color:'#F5C842', avatar:'ه' },
    { name: ar?'محمد العراقي':'Mohammed Al-Iraqi', role: ar?'مدير التصميم':'Design Director', color:'#F97316', avatar:'م' },
  ];
  return (
    <div>
      <div style={{ background:'var(--sidebar-bg)',padding:'60px 24px',textAlign:'center' }}>
        <div style={{ maxWidth:700,margin:'0 auto' }}>
          <div className="section-tag">{ar?'من نحن':'About Us'}</div>
          <h1 className="section-title" style={{ marginTop:10,color:'#fff' }}>{t('aboutTitle')}</h1>
          <p style={{ color:'#64748b',marginTop:12,fontSize:15,lineHeight:1.8 }}>{t('aboutSub')}</p>
        </div>
      </div>
      <section className="section"><div style={{ maxWidth:1380,margin:'0 auto' }}>
        <div className="grid-2" style={{ gap:24 }}>
          <div className="card"><div className="card-body"><div style={{ fontSize:'2rem',marginBottom:14 }}>🎯</div><h3 style={{ marginBottom:10,color:'var(--primary)' }}>{t('ourMission')}</h3><p style={{ color:'var(--text-muted)',fontSize:14,lineHeight:1.8 }}>{t('missionText')}</p></div></div>
          <div className="card"><div className="card-body"><div style={{ fontSize:'2rem',marginBottom:14 }}>🔭</div><h3 style={{ marginBottom:10,color:'var(--accent)' }}>{t('ourVision')}</h3><p style={{ color:'var(--text-muted)',fontSize:14,lineHeight:1.8 }}>{t('visionText')}</p></div></div>
        </div>
      </div></section>
      <section className="section" style={{ background:'var(--bg-secondary)',borderTop:'1px solid var(--border)' }}><div style={{ maxWidth:1380,margin:'0 auto' }}>
        <div className="section-header"><h2 className="section-title">{t('ourValues')}</h2></div>
        <div className="grid-3">{(values||[]).map(([icon,title,desc])=><div key={title} className="card"><div className="card-body"><div style={{ fontSize:'2rem',marginBottom:10 }}>{icon}</div><h4 style={{ marginBottom:8 }}>{title}</h4><p style={{ fontSize:13,color:'var(--text-muted)',lineHeight:1.7 }}>{desc}</p></div></div>)}</div>
      </div></section>
      <section className="section"><div style={{ maxWidth:1380,margin:'0 auto' }}>
        <div className="section-header"><h2 className="section-title">{t('ourTeam')}</h2></div>
        <div className="grid-4">{(team||[]).map(m=><div key={m.name} className="card"><div className="card-body" style={{ textAlign:'center' }}><div className="avatar" style={{ width:64,height:64,fontSize:24,background:m.color,margin:'0 auto 12px' }}>{m.avatar}</div><h4 style={{ fontSize:14,marginBottom:6 }}>{m.name}</h4><p style={{ fontSize:12,color:'var(--text-muted)' }}>{m.role}</p></div></div>)}</div>
      </div></section>
      <section style={{ background:'var(--sidebar-bg)',padding:'48px 24px',textAlign:'center' }}>
        <div style={{ maxWidth:600,margin:'0 auto' }}>
          <h2 style={{ color:'#fff',marginBottom:12 }}>{t('contactUs')}</h2>
          <div style={{ display:'flex',gap:12,justifyContent:'center',flexWrap:'wrap',marginBottom:24 }}>
            {[['📧','info@ertiqaa.iq'],['📱','+964 770 000 0000'],['🏢',ar?'البصرة، العراق':'Basra, Iraq']].map(([icon,text])=>(
              <div key={text} style={{ background:'rgba(255,255,255,.06)',border:'1px solid rgba(255,255,255,.1)',borderRadius:10,padding:'12px 20px',display:'flex',alignItems:'center',gap:8,fontSize:13,color:'#94a3b8' }}><span>{icon}</span><span>{text}</span></div>
            ))}
          </div>
          <button className="btn btn-primary btn-lg" onClick={()=>nav('/courses')}>{ar?'ابدأ التعلم الآن':'Start Learning Now'}</button>
        </div>
      </section>
      <Footer lang={lang}/>
    </div>
  );
}
