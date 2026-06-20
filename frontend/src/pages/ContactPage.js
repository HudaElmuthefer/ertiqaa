import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { Footer } from '../components/index';

export default function ContactPage() {
  const { lang } = useApp();
  const nav = useNavigate();
  const ar = lang === 'ar';
  const [form, setForm] = useState({ name:'', email:'', subject:'', message:'' });
  const [sent, setSent] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    setSent(true);
    setForm({ name:'', email:'', subject:'', message:'' });
    setTimeout(() => setSent(false), 5000);
  };

  const info = [
    { icon:'📧', label: ar?'البريد الإلكتروني':'Email', value:'halmuthefer@gmail.com', link:'mailto:halmuthefer@gmail.com' },
    { icon:'📱', label: ar?'واتساب / هاتف':'WhatsApp / Phone', value:'+964 771 409 7770', link:'https://wa.me/9647714097770' },
    { icon:'📍', label: ar?'الموقع':'Location', value: ar?'البصرة، العراق':'Basra, Iraq', link:null },
    { icon:'💼', label:'LinkedIn', value:'huda-elmuthefer', link:'https://linkedin.com/in/huda-elmuthefer' },
    { icon:'🐙', label:'GitHub', value:'HudaElmuthefer', link:'https://github.com/HudaElmuthefer' },
  ];

  const subjects = ar ? ['استفسار عن الدورات','التعاون والشراكة','مشكلة تقنية','الانضمام كمدرب','إعلان على المنصة','أخرى']
                      : ['Course Inquiry','Partnership','Technical Issue','Join as Instructor','Advertising','Other'];

  return (
    <div>
      {/* Hero */}
      <div style={{ background:'var(--sidebar-bg)', padding:'56px 24px', textAlign:'center', borderBottom:'1px solid rgba(255,255,255,.06)' }}>
        <div style={{ maxWidth:700, margin:'0 auto' }}>
          <div style={{ width:96, height:96, borderRadius:'50%', background:'linear-gradient(135deg,var(--primary),#f97316)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'2.8rem', margin:'0 auto 20px', border:'4px solid rgba(245,200,66,.25)' }}>👩‍💻</div>
          <h1 style={{ fontSize:'clamp(1.6rem,3vw,2.2rem)', fontWeight:900, color:'#fff', marginBottom:8 }}>
            {ar ? 'هدى عبد العظيم' : 'Huda Elmuthefer'}
          </h1>
          <p style={{ color:'var(--primary)', fontWeight:700, fontSize:15, marginBottom:6 }}>
            {ar ? 'رئيسة قسم IT | مطوّرة Full Stack | مؤسسة أكاديمية ارتقاء' : 'Head of IT | Full Stack Developer | Founder of Ertiqaa Academy'}
          </p>
          <p style={{ color:'#64748b', fontSize:14, lineHeight:1.7, maxWidth:500, margin:'0 auto 24px' }}>
            {ar ? 'مهندسة معلومات من البصرة، متخصصة في بناء الأنظمة التعليمية وإدارة تقنية المعلومات. أسعد بالتواصل معكم.' : 'IT Engineer from Basra, specialized in educational systems and IT management. Always happy to connect.'}
          </p>
          <div style={{ display:'flex', gap:10, justifyContent:'center', flexWrap:'wrap' }}>
            <a href="https://wa.me/9647714097770" target="_blank" rel="noreferrer" className="btn btn-primary" style={{ textDecoration:'none' }}>
              💬 WhatsApp
            </a>
            <a href="mailto:halmuthefer@gmail.com" className="btn btn-outline" style={{ textDecoration:'none', borderColor:'rgba(255,255,255,.2)', color:'#94a3b8' }}>
              📧 Email
            </a>
            <a href="https://linkedin.com/in/huda-elmuthefer" target="_blank" rel="noreferrer" className="btn btn-outline" style={{ textDecoration:'none', borderColor:'rgba(255,255,255,.2)', color:'#94a3b8' }}>
              💼 LinkedIn
            </a>
          </div>
        </div>
      </div>

      <section style={{ padding:'48px 24px' }}>
        <div style={{ maxWidth:1100, margin:'0 auto', display:'grid', gridTemplateColumns:'1fr 1.4fr', gap:36, alignItems:'start' }}>
          {/* Info */}
          <div>
            <h2 style={{ fontSize:20, fontWeight:800, marginBottom:20 }}>{ar?'معلومات التواصل':'Contact Info'}</h2>
            <div style={{ display:'flex', flexDirection:'column', gap:12, marginBottom:28 }}>
              {(info||[]).map(i=>(
                <div key={i.label} className="card" style={{ padding:'14px 18px', display:'flex', alignItems:'center', gap:14 }}>
                  <div style={{ width:44, height:44, background:'rgba(245,200,66,.1)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0 }}>{i.icon}</div>
                  <div>
                    <div style={{ fontSize:11, fontWeight:700, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'.05em', marginBottom:2 }}>{i.label}</div>
                    {i.link
                      ? <a href={i.link} target={i.link.startsWith('http')?'_blank':undefined} rel="noreferrer" style={{ fontSize:14, fontWeight:600, color:'var(--primary)', textDecoration:'none' }}>{i.value}</a>
                      : <div style={{ fontSize:14, fontWeight:600 }}>{i.value}</div>
                    }
                  </div>
                </div>
              ))}
            </div>
            {/* Quick CTA buttons */}
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              <a href="https://wa.me/9647714097770" target="_blank" rel="noreferrer" style={{ textDecoration:'none' }}>
                <button className="btn btn-success" style={{ width:'100%', justifyContent:'center', padding:13 }}>
                  💬 {ar?'تواصل عبر واتساب (07714097770)':'WhatsApp Chat (07714097770)'}
                </button>
              </a>
              <a href="mailto:halmuthefer@gmail.com" style={{ textDecoration:'none' }}>
                <button className="btn btn-outline" style={{ width:'100%', justifyContent:'center', padding:13 }}>
                  📧 halmuthefer@gmail.com
                </button>
              </a>
              <a href="tel:+9647714097770" style={{ textDecoration:'none' }}>
                <button className="btn btn-outline" style={{ width:'100%', justifyContent:'center', padding:13 }}>
                  📱 +964 771 409 7770
                </button>
              </a>
            </div>
          </div>

          {/* Form */}
          <div>
            <h2 style={{ fontSize:20, fontWeight:800, marginBottom:20 }}>{ar?'أرسل رسالة':'Send a Message'}</h2>
            <div className="card">
              <div className="card-body">
                {sent ? (
                  <div style={{ textAlign:'center', padding:'36px 0' }}>
                    <div style={{ fontSize:'3.5rem', marginBottom:14 }}>✅</div>
                    <h3 style={{ color:'var(--success)', marginBottom:8 }}>{ar?'تم الإرسال بنجاح!':'Sent Successfully!'}</h3>
                    <p style={{ fontSize:13, color:'var(--text-muted)' }}>{ar?'شكراً لتواصلك! سنرد عليك قريباً.':'Thank you! We will reply soon.'}</p>
                  </div>
                ) : (
                  <form onSubmit={submit}>
                    <div className="grid-2">
                      <div className="form-group">
                        <label className="form-label">{ar?'الاسم الكامل':'Full Name'} *</label>
                        <input className="form-control" required value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder={ar?'اسمك الكامل...':'Your name...'}/>
                      </div>
                      <div className="form-group">
                        <label className="form-label">{ar?'البريد الإلكتروني':'Email'} *</label>
                        <input className="form-control" type="email" required value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="your@email.com"/>
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">{ar?'الموضوع':'Subject'} *</label>
                      <select className="form-control" required value={form.subject} onChange={e=>setForm(f=>({...f,subject:e.target.value}))}>
                        <option value="">{ar?'اختر الموضوع...':'Select subject...'}</option>
                        {(subjects||[]).map(s=><option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">{ar?'رسالتك':'Message'} *</label>
                      <textarea className="form-control" rows={5} required value={form.message} onChange={e=>setForm(f=>({...f,message:e.target.value}))} style={{ resize:'vertical' }} placeholder={ar?'اكتب رسالتك هنا...':'Write your message...'}/>
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width:'100%', justifyContent:'center', padding:13, fontSize:15 }}>
                      📤 {ar?'إرسال الرسالة':'Send Message'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
      <Footer lang={lang}/>
    </div>
  );
}
